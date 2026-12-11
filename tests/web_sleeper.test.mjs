// The web copy of Neuron (docs/beta, served by GitHub Pages) pulls Sleeper itself, with no Claude
// and no sign-in, and keeps everything on the device. These tests use an invented copy of
// Sleeper's API (tests/fixtures/sleeper_api.json): no real people or leagues.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { tick } from './harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/sleeper_api.json'), 'utf8'));
const WEB = 'docs/beta';
const clone = v => JSON.parse(JSON.stringify(v));
const fixtureGet = async p => { if (!(p in API)) throw new Error('fixture has no ' + p); return clone(API[p]); };

test('web pull gives exactly what sleeper_pull.py gives for the same leagues', () => {
  // pull_web.js is a plain browser script, so load it the way the page does.
  const ctx = vm.createContext({ fetch() { throw new Error('no network in this test'); } });
  vm.runInContext(readFileSync(path.join(ROOT, 'synapses/sleeper/pull_web.js'), 'utf8'), ctx);
  const sleeperPull = ctx.sleeperPull;
  const dir = mkdtempSync(path.join(os.tmpdir(), 'neuron-pull-'));
  try {
    execFileSync('python3', ['-I', path.join(ROOT, 'tests/fixtures/run_sleeper_pull.py'), 'test_user', path.join(dir, 'out.json')]);
    const py = JSON.parse(readFileSync(path.join(dir, 'out.json'), 'utf8'));
    return sleeperPull('test_user', { get: fixtureGet }).then(r => { const js = clone(r);
      delete py.pulledAt; delete js.pulledAt;
      assert.equal(js.leagues.length, 2, 'the league without my roster is skipped');
      assert.deepEqual(js, py);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

async function openWeb({ storage = null, sleeper = 'ok' } = {}) {
  let html = readFileSync(path.join(ROOT, WEB, 'index.html'), 'utf8');
  const ext = readFileSync(path.join(ROOT, WEB, 'neuron_ext.js'), 'utf8');
  html = html.replace(/<link[^>]+fonts\.g[^>]+>/g, '')
    .replace(/<script src="https:\/\/cdnjs[^"]+"><\/script>/g, '')
    .replace('<script src="neuron_ext.js"></script>', () => '<script>' + ext.replace(/<\/script/g, '<\\/script') + '</script>');
  const errors = [], fetches = [];
  const vc = new VirtualConsole();
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errors.push('jsdom: ' + e.message); });
  const dom = new JSDOM(html, {
    url: 'https://pages.test/Neuron/beta/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.scrollTo = () => {}; w.innerWidth = 390;
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.HTMLElement.prototype.scrollIntoView = () => {}; w.HTMLElement.prototype.scrollTo = () => {};
      w.fetch = async url => {
        url = String(url); fetches.push(url);
        const base = 'https://api.sleeper.app/v1';
        if (sleeper === 'down' || !url.startsWith(base)) throw new TypeError('Failed to fetch');
        const p = url.slice(base.length);
        if (!(p in API)) return { ok: false, status: 404, json: async () => null };
        return { ok: true, status: 200, json: async () => clone(API[p]) };
      };
      if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
      w.addEventListener('error', e => errors.push('uncaught: ' + (e.error && e.error.stack || e.message)));
      w.addEventListener('unhandledrejection', e => errors.push('unhandled: ' + (e.reason && e.reason.stack || e.reason)));
    },
  });
  const w = dom.window, d = w.document;
  await tick(80);
  const $ = s => d.querySelector(s);
  const p = {
    w, d, $, errors, fetches,
    async click(sel) { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('nothing to click: ' + sel); el.click(); await tick(40); return el; },
    async fantasy() { await tick(30); return $('#pg-fantasy'); },
    async setUser(name) { const R = await p.fantasy(); R.querySelector('#fbUser').value = name;
      R.querySelector('#fbForm').dispatchEvent(new w.Event('submit', { cancelable: true })); await tick(60); },
    storage() { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; },
    close() { try { w.close(); } catch {} },
  };
  OPEN.add(p);
  return p;
}
const OPEN = new Set();
test.afterEach(() => { for (const p of OPEN) p.close(); OPEN.clear(); });
const notSleeper = urls => urls.filter(u => !u.startsWith('https://api.sleeper.app/v1/'));
const waitFor = async (fn, ms = 2000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await tick(25); } return false; };

test('web: username, one tap on Sync with Sleeper, leagues show and stay after a reload', async () => {
  const p = await openWeb();
  const R = await p.fantasy();
  assert.ok(R.querySelector('[data-fb-setup]'), 'setup card first');
  await p.setUser('test_user');
  const b = p.$('#pg-fantasy #fbPull');
  assert.ok(b, 'Sync with Sleeper button');
  assert.equal(b.tagName, 'BUTTON', 'on the web it syncs in place, no Claude link');
  assert.equal(p.$('#pg-fantasy a[href^="https://claude.ai/"]'), null, 'nothing sends you to Claude');
  await p.click(b);
  assert.ok(await waitFor(() => /SLEEPER · WEEK 14/.test(p.$('#pg-fantasy').textContent)), 'leagues appear');
  const saved = JSON.parse(p.storage()['neuron-local-db']);
  assert.equal(saved.fantasy.sleeper.leagues.length, 2, 'kept on this device');
  assert.equal(saved.settings.profile.sleeper, 'test_user');
  assert.ok(p.$('#pg-fantasy #fbPull2'), 'Sync again from settings');
  assert.equal(p.$('#pg-fantasy #fbCopy'), null, 'no Copy request on the web');
  assert.deepEqual(notSleeper(p.fetches), [], 'only Sleeper is called');
  assert.deepEqual(p.errors, []);
  const kept = p.storage(); p.close();

  const p2 = await openWeb({ storage: kept });
  const R2 = await p2.fantasy();
  assert.match(R2.textContent, /SLEEPER · WEEK 14/, 'still there after a reload');
  assert.deepEqual(p2.fetches, [], 'no new pull until you tap Sync');
  await p2.click('#pg-fantasy #fbPull2');
  assert.ok(await waitFor(() => p2.fetches.some(u => u.endsWith('/user/test_user'))), 'Sync again pulls fresh');
  assert.ok(!p2.fetches.some(u => u.endsWith('/players/nfl')), 'player list reused for 24 hours');
  assert.deepEqual(p2.errors, []);
});

test('web: an unknown username and an unreachable Sleeper both explain themselves', async () => {
  const p = await openWeb();
  await p.setUser('nobody');
  await p.click('#pg-fantasy #fbPull');
  assert.ok(await waitFor(() => /No Sleeper user named nobody/.test((p.$('#fbStatus') || {}).textContent || '')));
  assert.equal(p.$('#pg-fantasy #fbPull').disabled, false, 'can try again');
  assert.deepEqual(p.errors, []);
  p.close();

  const q = await openWeb({ sleeper: 'down' });
  await q.setUser('test_user');
  await q.click('#pg-fantasy #fbPull');
  assert.ok(await waitFor(() => /Couldn’t reach Sleeper/.test((q.$('#fbStatus') || {}).textContent || '')));
  assert.deepEqual(q.errors, []);
});

test('web: Clear Sleeper data removes the leagues from the device and keeps the username', async () => {
  const p = await openWeb();
  await p.setUser('test_user');
  await p.click('#pg-fantasy #fbPull');
  await waitFor(() => /SLEEPER · WEEK 14/.test(p.$('#pg-fantasy').textContent));
  await p.click('#pg-fantasy #fbClear');
  await p.click('#fbClearGo');
  await tick(60);
  const saved = JSON.parse(p.storage()['neuron-local-db']);
  assert.equal(saved.fantasy.sleeper, undefined);
  assert.ok(p.$('#pg-fantasy [data-fb-setup]'));
  assert.match(p.$('#pg-fantasy').textContent, /test_user/);
  assert.deepEqual(p.errors, []);
});

test('web build is current with the public edition and marked noindex while in beta', () => {
  const html = readFileSync(path.join(ROOT, WEB, 'index.html'), 'utf8');
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.ok(html.includes('db=neuronLocalDB()'), 'falls back to on-device storage');
  assert.equal(readFileSync(path.join(ROOT, WEB, 'neuron_ext.js'), 'utf8'), readFileSync(path.join(ROOT, 'editions/fantasy-pokemon/neuron_ext.js'), 'utf8'));
});
