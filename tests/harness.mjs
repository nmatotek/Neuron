// Loads a built Neuron page into jsdom with a fake `window.claude` (in-memory private storage, user, sample, connectors).
// No network, no real browser. Layout checks at phone and desktop width run separately in CI (tests/layout.spec.mjs).
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

/** In-memory stand-in for the artifact database: documents keyed by full path. */
export function fakeDb(store = new Map()) {
  const subs = [];
  const docsIn = col => [...store.entries()].filter(([p]) => p.slice(0, p.lastIndexOf('/')) === col)
    .map(([p, v]) => ({ id: p.slice(p.lastIndexOf('/') + 1), exists: true, data: () => Object.freeze({ ...v }) }));
  const notify = () => subs.forEach(s => setTimeout(() => { if (!s.owner.dead) s.cb({ docs: docsIn(s.col), metadata: { fromCache: false } }); }, 0));
  const writes = [];
  return {
    store, writes,
    /** A view of the same documents for one open page; `owner.dead` stops its listeners when the page closes. */
    viewFor(owner) { const base = this; return { collection: col => { const c = base.collection(col, owner); return c; } }; },
    collection(col, owner = {}) {
      return {
        doc(id) {
          const p = col + '/' + id;
          return {
            async set(v) { writes.push(p); store.set(p, JSON.parse(JSON.stringify(v))); notify(); },
            async get() { return { exists: store.has(p), data: () => store.get(p) }; },
            async delete() { store.delete(p); notify(); },
          };
        },
        onSnapshot(cb) { const s = { col, cb, owner }; subs.push(s); setTimeout(() => { if (!owner.dead) cb({ docs: docsIn(col), metadata: { fromCache: false } }); }, 0); return () => { owner.dead = true; }; },
      };
    },
  };
}

export function fakeClaude({ db = fakeDb(), uid = 'u_test', owner = true, sampleReply = null, mcp = null } = {}) {
  const calls = { sample: [], mcp: [] };
  const life = { dead: false };
  const sample = async (input, opts) => { calls.sample.push({ input, opts }); return { text: typeof sampleReply === 'function' ? sampleReply(input) : JSON.stringify(sampleReply || {}) }; };
  sample.json = async input => { calls.sample.push({ input, json: true }); return typeof sampleReply === 'function' ? sampleReply(input) : (sampleReply || {}); };
  const caps = {
    db: db.viewFor(life),
    user: { id: async () => uid, isOwner: async () => owner },
    sample,
    mcp: mcp && {
      watchTool(server, tool, input, handler) { calls.mcp.push({ server, tool, input, watch: true }); setTimeout(() => handler({ type: 'data', result: { payload: mcp(server, tool, input) } }), 0); return () => {}; },
      async callTool(server, tool, input) { calls.mcp.push({ server, tool, input }); return { payload: mcp(server, tool, input) }; },
    },
  };
  return { calls, db, life, api: { use: async name => caps[name] ?? null } };
}

/**
 * Open a built page. `claude` is a fakeClaude() or null (outside Claude: device mode).
 * Returns helpers to click, type and read the page, plus every error the page logged.
 */
export async function open(file, { claude = null, storage = null, width = 390 } = {}) {
  let html = readFileSync(path.join(ROOT, 'dist', file), 'utf8');
  html = html.replace(/<link[^>]+fonts\.g[^>]+>/g, ''); // no network in tests
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errors.push('jsdom: ' + e.message + (e.detail ? ' ' + e.detail : '')); });
  const dom = new JSDOM(html, {
    url: 'https://artifact.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,';
      w.scrollTo = () => {};
      w.innerWidth = width;
      if (claude) w.claude = claude.api;
      if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
      w.addEventListener('error', e => errors.push('uncaught: ' + (e.error && e.error.stack || e.message)));
      w.addEventListener('unhandledrejection', e => errors.push('unhandled: ' + (e.reason && e.reason.stack || e.reason)));
    },
  });
  const w = dom.window, d = w.document;
  await tick(30);
  const $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const page = {
    dom, w, d, $, $$, errors,
    text: (s = '#app') => ($(s) || {}).textContent || '',
    async click(sel) { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('nothing to click: ' + sel); el.click(); await tick(20); return el; },
    async type(sel, value) { const el = $(sel); if (!el) throw new Error('no field: ' + sel); el.value = value; el.dispatchEvent(new w.Event('input', { bubbles: true })); await tick(5); return el; },
    async go(id) { const b = $(`#nav [data-go="${id}"]`); if (!b) throw new Error('no tab button for ' + id); await page.click(b); },
    async wizard(name, { tabs } = {}) {
      await page.type('#wzName', name); await page.click('[data-wz-next]');
      if (tabs) for (const c of $$('[data-wz-tab]')) { const want = tabs.includes(c.dataset.wzTab); if (c.checked !== want) { c.checked = want; c.dispatchEvent(new w.Event('change')); } }
      await page.click('[data-wz-next]'); await page.click('[data-wz-done]'); await tick(30);
    },
    async pin(digits) { for (const k of digits) await page.click(`[data-pin-key="${k}"]`); await tick(30); },
    close() { if (claude) claude.life.dead = true; w.close(); },
  };
  return page;
}

export function editions() {
  return ['full', 'cards', 'fantasy'].map(e => JSON.parse(readFileSync(path.join(ROOT, 'editions', e + '.json'), 'utf8')));
}
