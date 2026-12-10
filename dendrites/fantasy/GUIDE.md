## Fantasy refresh (each time the person asks)

The page can't reach Sleeper itself (artifact pages can't call outside sites), so you pull a snapshot and save it to the person's copy.

1. Get the Sleeper username from their request. If it isn't there, ask them (their saved username is private to them, even from you). Never ask for a password; Sleeper's API is public and read-only.
2. Make `sleeper.json` with one of these, in order:
   - **A. Run the pull script** in your own workspace: save the text of `<script type="text/plain" id="pull-script">` in this page as `sleeper_pull.py`, then run `python3 sleeper_pull.py USERNAME --out sleeper.json`. If the request to `api.sleeper.app` is refused, don't look for another route; go to B.
   - **B. The person runs it on a laptop**: give them the script and these steps: save it as `sleeper_pull.py`, open Terminal (Mac) or PowerShell (Windows) in that folder, run `python3 sleeper_pull.py USERNAME` (Windows: `py sleeper_pull.py USERNAME`), then attach the `sleeper.json` it writes to the chat.
   - **C. Web fetch**, if A and B both fail: rebuild the same JSON from the public endpoints `https://api.sleeper.app/v1/user/{name}`, `/v1/state/nfl`, `/v1/user/{id}/leagues/nfl/{season}`, then per league `/v1/league/{id}/rosters`, `/users` and `/matchups/{week}`. Don't fetch `/v1/players/nfl` (several MB); resolve names one at a time with `https://api.sleeper.app/stats/nfl/player/{id}?season_type=regular&season={season}&grouping=season`.
3. **Projections and Who to Play (optional, when they ask for lineup help):** add these fields to the same JSON.
   - `proj: {playerId: [projectedPoints, opponentTeamCode]}`, `projWeek` (the week), `projSrc` (where the numbers came from), `projAt` (ms).
   - `factors: {week, src, at, inj: {playerId: ["Q"|"D"|"OUT", "short note"]}, use: {playerId: [games, snaps, teamSnaps, passAtt, rushAtt, targets, redZoneRush, redZoneTargets, "as of"]}, vegas: {TEAM: [impliedTeamTotal, spread]}}`. Use recent usage and injury news from reliable sources; leave out what you can't find rather than guessing.
4. **Save it to their Neuron:** on their own artifact (not the shared template), `db_write` op `set` at path `sync/fantasy` with data `{"k":"fantasy","v":"<the whole JSON as one string>","at":<now in ms>}` (pass `ifVersion` if the document already exists; `db_get` first). The page picks it up the next time they open it or tap ⟳.
5. Tell them in a line or two what changed, for example "Week 15 is in: you're 2nd and facing Team X."

### JSON shape the page reads

```
{week, season, playoffStart, pulledAt(ms), user,
 myScore:{leagueId:pts}, oppScore:{leagueId:pts},
 leagues:[{id, name, short, teams, me(roster_id), type, note, slots[],
   starters:[{id,n,pos,tm,pts?}], bench:[...], benchMore, ir:[...],
   standings:[[roster_id, team_name, display_name, wins, losses, pf]],
   opp:{rid, team, user}, oppStarters:[...],
   matchups:[{a,b,pa,pb}], lineups:{"roster_id":["Name|POS|TEAM", ...]}}],
 proj?, projWeek?, projSrc?, projAt?, factors?}
```

The person can also paste a `sleeper.json` straight into the Fantasy tab.
