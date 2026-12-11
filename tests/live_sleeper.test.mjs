// Live check against Sleeper's real public API (CI only: set LIVE_SLEEPER=1). Makes sure the data
// the web copy reads still has the shape our made-up fixture assumes. It sends no one's username:
// the only user lookup is a random name that can't exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = process.env.LIVE_SLEEPER === '1';
const API = 'https://api.sleeper.app/v1';
const store = new Map();
const ctx = vm.createContext({
  fetch, JSON, Date, Math, Object, encodeURIComponent,
  localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
});
vm.runInContext(readFileSync(path.join(ROOT, 'synapses/sleeper/pull_web.js'), 'utf8'), ctx);
const get = async p => { const r = await fetch(API + p); assert.ok(r.ok, `${p} answered ${r.status}`); return r.json(); };

test('this week: Sleeper still reports a season and a week', { skip: !LIVE }, async () => {
  const s = await get('/state/nfl');
  assert.match(String(s.league_season || s.season), /^20\d\d$/);
  assert.ok(Number(s.display_week ?? s.week) >= 0, 'week is a number');
});

test('player list: names, positions and team defenses are where the web copy reads them, and the saved copy fits on a phone', { skip: !LIVE, timeout: 60000 }, async () => {
  const slim = await ctx.sleeperPlayers(get);
  const all = Object.values(slim);
  assert.ok(all.length > 3000, `only ${all.length} players`);
  const named = all.filter(p => p.n && p.pos).length;
  assert.ok(named / all.length > 0.95, `only ${named} of ${all.length} have a name and position`);
  assert.equal(slim.PIT && slim.PIT.pos, 'DEF', 'team defenses are keyed by team');
  const saved = store.get('neuron-sleeper-players') || '';
  assert.ok(saved.length > 0, 'kept on the device for 24 hours');
  // Safari allows about 5 MB per site and counts 2 bytes a character.
  assert.ok(saved.length * 2 < 3.5e6, `saved player list is ${(saved.length * 2 / 1e6).toFixed(1)} MB`);
});

test('unknown username: Sleeper answers with nothing and the sync says so', { skip: !LIVE }, async () => {
  const nobody = 'nrn' + Math.random().toString(36).slice(2, 12) + 'x';
  assert.equal(await get('/user/' + nobody), null);
  await assert.rejects(ctx.sleeperPull(nobody, { get }), /No Sleeper user named/);
});

// Real leagues (CI only, REAL_LEAGUES=1): the owner's own when the repo has a SLEEPER_USERNAME
// secret, otherwise a public account found by tests/live_seed.mjs. The repo and its CI logs are
// public, so this test prints only counts and pass/fail: no usernames, names or data, and no
// assertion that could print a value.
const REAL = LIVE && process.env.REAL_LEAGUES === '1';
const check = (ok, what) => { if (!ok) throw new Error(what); };

test('real leagues: the web copy pulls every league, matching sleeper_pull.py', { skip: !REAL, timeout: 180000 }, async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const os = await import('node:os');
  const { findRealUser } = await import('./live_seed.mjs');
  const who = await findRealUser(get).catch(() => null);
  check(who, 'could not find a Sleeper account with leagues this season');
  let js;
  try { js = JSON.parse(JSON.stringify(await ctx.sleeperPull(who.username, { get }))); }
  catch { throw new Error('the web pull failed'); }
  check(js.leagues.length > 0, 'no leagues came back');
  for (const [i, L] of js.leagues.entries()) {
    const n = `league ${i + 1}`;
    check(L.id && L.name && L.teams > 0, `${n}: missing id, name or team count`);
    check(Array.isArray(L.slots) && L.slots.length > 0, `${n}: no lineup slots`);
    check(Array.isArray(L.starters) && L.starters.length === L.slots.length, `${n}: starters don't match slots`);
    check(L.starters.every(p => p.n && p.pos), `${n}: a starter has no name or position`);
    check(Array.isArray(L.standings) && L.standings.length === L.teams, `${n}: standings don't list every team`);
    check(L.me >= 1 && L.me <= L.teams, `${n}: the team's place is missing`);
  }
  const sig = d => d.leagues.map(L => [L.id, L.teams, L.type, L.slots.join(), L.starters.map(p => p.id).join(), L.standings.length].join('|')).sort().join('\n');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'neuron-live-'));
  try {
    try { execFileSync('python3', ['-I', path.join(ROOT, 'synapses/sleeper/sleeper_pull.py'), who.username, '--week', String(js.week), '--out', path.join(dir, 'out.json')], { stdio: 'ignore' }); }
    catch { throw new Error('sleeper_pull.py failed'); }
    const py = JSON.parse(readFileSync(path.join(dir, 'out.json'), 'utf8'));
    check(sig(py) === sig(js), 'the web pull and sleeper_pull.py disagree');
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log(`# real leagues (${who.source}): ${js.leagues.length} pulled, week ${js.week}, matches sleeper_pull.py`);
});
