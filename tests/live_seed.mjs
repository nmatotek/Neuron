// Finds a Sleeper account with leagues this season, for the live "real leagues" checks. Uses the
// SLEEPER_USERNAME secret when the repo has one; otherwise tries a few common public usernames.
// Whatever it finds is used only in memory during the CI run: never printed, saved or uploaded.
const API = 'https://api.sleeper.app/v1';
const CANDIDATES = ['sleeper', 'mike', 'chris', 'matt', 'john', 'dan', 'alex', 'josh', 'ryan', 'kevin', 'brian', 'jake', 'tyler', 'andrew'];

export async function sleeperJSON(p) {
  const r = await fetch(API + p);
  if (!r.ok) throw new Error(`Sleeper answered ${r.status}`);
  return r.json();
}

export async function findRealUser(get = sleeperJSON) {
  if (process.env.SLEEPER_USERNAME) return { username: process.env.SLEEPER_USERNAME, source: 'secret' };
  const state = (await get('/state/nfl')) || {};
  const season = state.league_season || state.season;
  for (const c of CANDIDATES) {
    const u = await get('/user/' + c);
    if (!u || !u.user_id) continue;
    const leagues = (await get(`/user/${u.user_id}/leagues/nfl/${season}`)) || [];
    for (const L of leagues.slice(0, 3)) {
      const rosters = (await get(`/league/${L.league_id}/rosters`)) || [];
      const mine = rosters.some(r => r.owner_id === u.user_id || (r.co_owners || []).includes(u.user_id));
      if (mine && rosters.length >= 2) return { username: c, source: 'public account' };
    }
  }
  return null;
}
