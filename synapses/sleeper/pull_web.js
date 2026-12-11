/* ---------- Sleeper pull for the web build (GitHub Pages) ----------
   Only the web copy of Neuron includes this file: a page hosted outside Claude may call
   Sleeper's public API itself, so the pull needs no Claude and no sign-in. It is a line-for-line
   port of synapses/sleeper/sleeper_pull.py and writes the same shape to fantasy/sleeper
   (tests/web_sleeper.test.mjs checks both give the same result). */
const SLEEPER_API = 'https://api.sleeper.app/v1';
const SLEEPER_SLOT = { SUPER_FLEX: 'SF', REC_FLEX: 'FLEX', WRRB_FLEX: 'FLEX', WRT_FLEX: 'FLEX', IDP_FLEX: 'IDP' };
const r2 = x => Math.round((x || 0) * 100) / 100;

async function sleeperGet(p) {
  const r = await fetch(SLEEPER_API + p);
  if (!r.ok) throw new Error('Sleeper answered ' + r.status);
  return r.json();
}

/* The full NFL player list is about 5 MB; Sleeper asks that it be fetched at most once a day,
   so a slim copy (name, position, team) is kept on the device for 24 hours. */
async function sleeperPlayers(get) {
  const KEY = 'neuron-sleeper-players';
  try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.t < 864e5 && c.d) return c.d; } catch {}
  const data = await get('/players/nfl');
  const slim = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (!v) continue;
    slim[k] = { n: (v.full_name || `${v.first_name || ''} ${v.last_name || ''}`).trim(), pos: v.position || '', tm: v.team || '' };
  }
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: slim })); } catch {}
  return slim;
}

async function sleeperPull(username, opt = {}) {
  const get = opt.get || sleeperGet;
  const user = await get('/user/' + encodeURIComponent(username));
  if (!user || !user.user_id) throw new Error(`No Sleeper user named ${username}`);
  const uid = user.user_id;
  const state = (await get('/state/nfl')) || {};
  const season = state.league_season || state.season;
  const week = opt.week || state.display_week || state.week || 1;
  const P = await (opt.players || sleeperPlayers)(get);

  const pl = (pid, pts) => {
    if (!pid || pid === '0') return { id: '0', n: 'Empty', pos: '—', tm: '' };
    const p = P[pid] || {};
    let name = p.n || pid;
    if (p.pos === 'DEF' && p.tm) name = name ? name.split(/\s+/).pop() : pid;
    const o = { id: pid, n: name, pos: p.pos || '?', tm: p.tm || '' };
    if (pts !== undefined && pts !== null) o.pts = r2(pts);
    return o;
  };

  const out = { week, season: parseInt(season, 10), playoffStart: null, pulledAt: Date.now(),
    user: user.display_name || username, leagues: [], myScore: {}, oppScore: {} };

  for (const lg of (await get(`/user/${uid}/leagues/nfl/${season}`)) || []) {
    const lid = lg.league_id;
    const st = lg.settings || {};
    const [rosters, usersList, mus0] = await Promise.all([
      get(`/league/${lid}/rosters`), get(`/league/${lid}/users`), get(`/league/${lid}/matchups/${week}`)]);
    const users = {}; for (const u of usersList || []) users[u.user_id] = u;
    const mus = mus0 || [];
    const team = r => { const u = users[r.owner_id] || {};
      return [((u.metadata || {}).team_name) || u.display_name || `Team ${r.roster_id}`, u.display_name || '']; };

    const mine = (rosters || []).find(r => r.owner_id === uid || (r.co_owners || []).includes(uid));
    if (!mine) continue;
    const me = mine.roster_id;
    const positions = lg.roster_positions || [];
    const slots = positions.filter(p => !['BN', 'IR', 'TAXI'].includes(p)).map(p => SLEEPER_SLOT[p] || p);
    const kind = { 2: 'Dynasty', 1: 'Keeper' }[st.type] || 'Redraft';
    const rec = (lg.scoring_settings || {}).rec || 0;
    const scoring = rec === 1 ? 'full PPR' : rec === 0.5 ? 'half PPR' : 'standard';
    const typ = [kind, ...(positions.includes('SUPER_FLEX') ? ['superflex'] : []), scoring].join(' · ');

    const standings = rosters.map(r => { const s = r.settings || {}; const [name, disp] = team(r);
      return [r.roster_id, name, disp, s.wins ?? 0, s.losses ?? 0, r2((s.fpts || 0) + (s.fpts_decimal || 0) / 100)]; });

    const byRid = {}; for (const m of mus) byRid[m.roster_id] = m;
    const pairs = new Map();
    for (const m of mus) if (m.matchup_id !== null && m.matchup_id !== undefined) {
      if (!pairs.has(m.matchup_id)) pairs.set(m.matchup_id, []); pairs.get(m.matchup_id).push(m); }
    const matchups = [...pairs.values()].filter(g => g.length === 2)
      .map(g => ({ a: g[0].roster_id, b: g[1].roster_id, pa: r2(g[0].points), pb: r2(g[1].points) }));
    const lineups = {};
    for (const [rid, m] of Object.entries(byRid)) lineups[String(rid)] = (m.starters || []).map(pid => pl(pid)).map(x => [x.n, x.pos, x.tm].join('|'));
    const mm = byRid[me] || {};
    const mySt = (mm.starters && mm.starters.length ? mm.starters : null) || mine.starters || [];
    const mySp = mm.starters_points || [];
    const starters = mySt.map((pid, i) => pl(pid, i < mySp.length ? mySp[i] : null));
    const reserve = mine.reserve || [], taxi = mine.taxi || [];
    const bench = (mine.players || []).filter(pid => !mySt.includes(pid) && !reserve.includes(pid) && !taxi.includes(pid)).map(pid => pl(pid));
    const om = matchups.find(x => x.a === me || x.b === me);
    const oppRid = om ? (om.a === me ? om.b : om.a) : null;
    const oppR = rosters.find(r => r.roster_id === oppRid) || null;
    const oppM = byRid[oppRid] || {};
    const oppSp = oppM.starters_points || [];
    out.leagues.push({
      id: lid, name: lg.name, short: (lg.name || 'League').slice(0, 18), teams: rosters.length,
      me, type: typ,
      note: st.league_average_match ? 'Records include a weekly win/loss vs the league median.' : '',
      slots, starters, bench: bench.slice(0, 20), benchMore: Math.max(0, bench.length - 20),
      ir: reserve.map(pid => pl(pid)), standings,
      opp: { rid: oppRid, team: oppR ? team(oppR)[0] : 'Bye', user: oppR ? team(oppR)[1] : '' },
      oppStarters: (oppM.starters || []).map((pid, i) => pl(pid, i < oppSp.length ? oppSp[i] : null)),
      matchups, lineups });
    out.playoffStart = out.playoffStart || (st.playoff_week_start ?? null);
    out.myScore[lid] = r2(mm.points);
    out.oppScore[lid] = r2(oppM.points);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { sleeperPull, sleeperPlayers };
