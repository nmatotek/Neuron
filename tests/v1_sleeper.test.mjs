// Sleeper sync on the v1.0 public builds (neuron/ and editions/fantasy-pokemon/, the pages the
// .skill files publish). Claude pages can't reach outside sites, so the page must never call Sleeper
// itself: it saves the username, opens a Claude chat with the request filled in, takes pasted data,
// and shows what Claude saves to fantasy/sleeper as soon as it lands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { fakeClaude, tick } from './harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILDS = ['neuron', 'editions/fantasy-pokemon'];

// Invented test data in the shape the page reads (no real people or leagues).
const SAMPLE = {
  week: 14, season: '2026', playoffStart: 15, pulledAt: Date.now(), user: 'test_user',
  myScore: { L1: 0 }, oppScore: { L1: 0 },
  leagues: [{
    id: 'L1', name: 'Test League', short: 'Test', teams: 4, me: 1, type: 'Redraft', note: '', slots: ['QB', 'RB'],
    starters: [{ id: 'p1', n: 'Alex Arrow', pos: 'QB', tm: 'AAA' }, { id: 'p2', n: 'Ben Bolt', pos: 'RB', tm: 'BBB' }],
    bench: [{ id: 'p3', n: 'Cal Cone', pos: 'WR', tm: 'CCC' }], benchMore: 0, ir: [],
    standings: [[1, 'Team One', 'one', 9, 4, 1500], [2, 'Team Two', 'two', 8, 5, 1450], [3, 'Team Three', 'three', 5, 8, 1300], [4, 'Team Four', 'four', 4, 9, 1200]],
    opp: { rid: 2, team: 'Team Two', user: 'two' },
    oppStarters: [{ id: 'p4', n: 'Dan Dash', pos: 'QB', tm: 'DDD' }, { id: 'p5', n: 'Eli Echo', pos: 'RB', tm: 'EEE' }],
    matchups: [{ a: 1, b: 2, pa: 0, pb: 0 }, { a: 3, b: 4, pa: 0, pb: 0 }],
    lineups: { 1: ['Alex Arrow|QB|AAA'], 2: ['Dan Dash|QB|DDD'] },
  }],
};

async function openV1(dir, { claude = null, storage = null } = {}) {
  let html = readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8');
  const ext = readFileSync(path.join(ROOT, dir, 'neuron_ext.js'), 'utf8');
  html = html.replace(/<link[^>]+fonts\.g[^>]+>/g, '')
    .replace(/<script src="https:\/\/cdnjs[^"]+"><\/script>/g, '')
    .replace('<script src="neuron_ext.js"></script>', () => '<script>' + ext.replace(/<\/script/g, '<\\/script') + '</script>');
  const errors = [], fetches = [];
  const vc = new VirtualConsole();
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errors.push('jsdom: ' + e.message); });
  const dom = new JSDOM(html, {
    url: 'https://artifact.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.scrollTo = () => {}; w.innerWidth = 390;
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.HTMLElement.prototype.scrollIntoView = () => {}; w.HTMLElement.prototype.scrollTo = () => {};
      w.fetch = async url => { fetches.push(String(url)); throw new TypeError('blocked by the page policy'); };
      if (claude) w.claude = claude.api;
      if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
      w.addEventListener('error', e => errors.push('uncaught: ' + (e.error && e.error.stack || e.message)));
      w.addEventListener('unhandledrejection', e => errors.push('unhandled: ' + (e.reason && e.reason.stack || e.reason)));
    },
  });
  const w = dom.window, d = w.document;
  await tick(60);
  const $ = s => d.querySelector(s);
  const p = {
    w, d, $, errors, fetches,
    async click(sel) { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('nothing to click: ' + sel); el.click(); await tick(30); return el; },
    async fantasy() { await tick(20); return $('#pg-fantasy'); }, // every page renders on load and on each change
    close() { if (claude) claude.life.dead = true; try { w.close(); } catch {} },
  };
  OPEN.add(p);
  return p;
}

// The v1.0 pages address documents by full path (db.doc('fantasy/sleeper')), as the artifact db allows.
function v1Claude() {
  const c = fakeClaude();
  const view = c.db.viewFor(c.life);
  const db = { collection: view.collection, doc: p => { const i = p.lastIndexOf('/'); return c.db.collection(p.slice(0, i), c.life).doc(p.slice(i + 1)); } };
  const use = c.api.use;
  c.api = { use: async name => name === 'db' ? db : use(name) };
  return c;
}
const OPEN = new Set();
test.afterEach(() => { for (const p of OPEN) p.close(); OPEN.clear(); });

const outside = urls => urls.filter(u => /^https?:/.test(u) && !/^https:\/\/artifact\.test\//.test(u));

for (const dir of BUILDS) {
  test(`${dir}: page never calls Sleeper or any outside site`, async () => {
    const src = readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8') + readFileSync(path.join(ROOT, dir, 'neuron_ext.js'), 'utf8');
    assert.doesNotMatch(src, /fetch\(\s*[`'"]https:\/\/api\.sleeper/, 'no direct fetch to Sleeper');
    assert.doesNotMatch(src, /async function syncFB/, 'old direct sync removed');
    assert.ok(src.includes('id="fantasy-guide"'), 'refresh guide for Claude is embedded');
  });

  test(`${dir}: first run asks for a username, then Sync opens a Claude chat with the request`, async () => {
    const c = v1Claude();
    const p = await openV1(dir, { claude: c });
    const R = await p.fantasy();
    assert.ok(R.querySelector('[data-fb-setup]'), 'setup card shown');
    assert.match(R.textContent, /Enter your Sleeper username/);
    assert.equal(R.querySelector('#fbAsk'), null, 'no Sync link before a username');
    R.querySelector('#fbUser').value = 'test_user';
    R.querySelector('#fbForm').dispatchEvent(new p.w.Event('submit', { cancelable: true }));
    await tick(40);
    assert.equal(c.db.store.get('settings/profile').sleeper, 'test_user', 'username saved privately');
    const a = p.$('#pg-fantasy #fbAsk');
    assert.ok(a, 'Sync with Sleeper link shown');
    assert.equal(a.tagName, 'A', 'a plain link, which Claude pages allow (buttons that open windows are blocked)');
    assert.match(a.href, /^https:\/\/claude\.ai\/new\?q=/);
    const q = decodeURIComponent(a.href.split('q=')[1]);
    assert.match(q, /username is test_user/);
    assert.match(q, /fantasy\/sleeper/);
    assert.match(q, /fantasy-guide/);
    await p.click(a);
    assert.match(p.$('#fbStatus').textContent, /Waiting for Claude/);
    // Claude saves the pull to the page's database: it shows up with no reload
    await c.db.collection('fantasy').doc('sleeper').set(SAMPLE);
    await tick(80);
    const R2 = await p.fantasy();
    assert.match(R2.textContent, /SLEEPER · WEEK 14/);
    assert.match(R2.textContent, /Team One/);
    assert.ok(R2.querySelector('[data-fb-settings] a[href^="https://claude.ai/new?q="]'), 'Sync again stays one tap away');
    assert.deepEqual(outside(p.fetches), [], 'no outside requests');
    assert.deepEqual(p.errors, []);
    p.close();
  });

  test(`${dir}: pasted Sleeper data loads, bad paste is refused, Clear removes it`, async () => {
    const c = v1Claude();
    const p = await openV1(dir, { claude: c, storage: { 'neuron-sleeper': 'test_user' } });
    await p.fantasy();
    await p.click('#pg-fantasy #fbPaste');
    p.$('#fbJson').value = '{"nope":1}';
    await p.click('#fbLoad');
    assert.equal(c.db.store.has('fantasy/sleeper'), false, 'bad data not saved');
    p.$('#fbJson').value = JSON.stringify(SAMPLE);
    await p.click('#fbLoad');
    assert.equal(c.db.store.get('fantasy/sleeper').week, 14, 'saved to fantasy/sleeper');
    const R = await p.fantasy();
    assert.match(R.textContent, /Team One/);
    await p.click('#pg-fantasy #fbClear');
    await p.click('#fbClearGo');
    assert.equal(c.db.store.has('fantasy/sleeper'), false, 'cleared');
    const R2 = await p.fantasy();
    assert.ok(R2.querySelector('[data-fb-setup]'), 'back to setup, username kept');
    assert.match(R2.textContent, /test_user/);
    assert.deepEqual(p.errors, []);
    p.close();
  });

  test(`${dir}: leagues saved without a username ask for one before Sync, never send a blank request`, async () => {
    const c = v1Claude();
    const p = await openV1(dir, { claude: c });
    await c.db.collection('fantasy').doc('sleeper').set(SAMPLE);
    await tick(80);
    const R = await p.fantasy();
    assert.match(R.textContent, /Team One/);
    assert.equal(R.querySelector('#fbAsk2'), null, 'no Sync link while the username is missing');
    await p.click('#pg-fantasy #fbNeedUser');
    const f = p.$('#fbForm2');
    assert.ok(f, 'username sheet opens');
    p.$('#fbUser2').value = 'test_user';
    f.dispatchEvent(new p.w.Event('submit', { cancelable: true }));
    await tick(60);
    assert.equal(c.db.store.get('settings/profile').sleeper, 'test_user');
    const a = p.$('#pg-fantasy #fbAsk2');
    assert.ok(a, 'Sync link appears once the username is saved');
    assert.match(decodeURIComponent(a.href.split('q=')[1]), /username is test_user/);
    assert.deepEqual(p.errors, []);
    p.close();
  });

  test(`${dir}: outside Claude (no storage) the username is kept on the device and nothing errors`, async () => {
    const p = await openV1(dir);
    const R = await p.fantasy();
    R.querySelector('#fbUser').value = 'test_user';
    R.querySelector('#fbForm').dispatchEvent(new p.w.Event('submit', { cancelable: true }));
    await tick(40);
    assert.equal(p.w.localStorage.getItem('neuron-sleeper'), 'test_user');
    assert.ok(p.$('#pg-fantasy #fbAsk'));
    assert.deepEqual(outside(p.fetches), []);
    assert.deepEqual(p.errors, []);
    p.close();
  });
}
