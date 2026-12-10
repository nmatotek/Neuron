---
name: neuron-fantasy
description: Set up and refresh the Neuron · Fantasy dashboard (a Sleeper fantasy football artifact). Use when the person asks to set up Neuron Fantasy, "refresh Sleeper", "refresh my Neuron", update their fantasy dashboard, or pastes the dashboard's refresh request.
---

# Neuron · Fantasy

A personal fantasy football dashboard that lives as a Claude artifact. It shows every Sleeper league the person plays in: their matchup head to head, every game of the week (tap a game for both lineups), bench, IR, standings, a spinning particle core of their players and an Apple Watch–style honeycomb.

The page **cannot reach Sleeper itself** (artifact pages are blocked from calling outside sites). Claude pulls the data and writes it into the artifact's database. The page updates on its own when the data lands.

Files in this skill:
- `assets/neuron-fantasy.html`: the whole dashboard, one file.
- `scripts/sleeper_pull.py`: pulls everything from Sleeper's public API (no login) and writes `sleeper.json` in the exact shape the page reads. Python 3, standard library only.

## How the person uses it (phone + laptop)

- **Phone:** open the dashboard in the Claude app to look at it, tap through games and lineups, and copy the refresh request.
- **Laptop:** the heavier part. Run the pull script there (it downloads a ~5 MB player list once a day) and/or chat with Claude to refresh. An old laptop is fine: the script needs only Python 3.

## First-time setup (do this once)

1. **Publish the page as the person's own artifact.** Use the artifact tools (publish from files if available): publish `assets/neuron-fantasy.html` as `index.html`, title `Neuron · Fantasy`, icon `chart`.
2. **Declare its capabilities** right after publishing: `{"db":{"rules":[{"path":"","read":"owner","write":"owner"}]},"user":{}}`. Read the declaration first and pass its version.
3. Give the person the link. Tell them to open it, enter their **Sleeper username** and tap Save.
4. Do the first refresh (below).

If no artifact tools are available in the session, say so plainly: the dashboard needs Claude's artifact feature to publish and store data.

## Refresh (each time they ask)

Get the username from what they pasted. If it isn't there, read it from the artifact's db document `settings/profile` (field `sleeper`), or ask.

Produce `sleeper.json` with **one** of these, in order:

**A. Run the script in your own workspace.** `python3 scripts/sleeper_pull.py <username> --out sleeper.json`. This works only if `api.sleeper.app` is on the account's allowed domains. If the request is refused (403 or a proxy message), don't retry or look for another route; go to B.

**B. Have the person run it on their laptop.** This always works because their laptop reaches the internet directly. Give them these exact steps:
   1. Save `sleeper_pull.py` somewhere easy, such as a `Neuron` folder.
   2. Open Terminal (Mac) or PowerShell (Windows) in that folder.
   3. Run `python3 sleeper_pull.py THEIR_USERNAME` (on Windows: `py sleeper_pull.py THEIR_USERNAME`).
   4. Attach the `sleeper.json` it creates to the chat. If the Claude desktop app has that folder connected, read it from there instead.

**C. Fallback with web fetch, if A and B both fail.** Rebuild the same JSON from these public endpoints: `/v1/user/{name}`, `/v1/state/nfl`, `/v1/user/{id}/leagues/nfl/{season}`, then for each league `/rosters`, `/users` and `/matchups/{week}`. Do **not** fetch `/v1/players/nfl` (3.7 MB); resolve player names one at a time with `https://api.sleeper.app/stats/nfl/player/{id}?season_type=regular&season={season}&grouping=season`, which includes name, position and team. Send many calls in parallel. Prioritize the person's starters, bench and opponent; other teams' lineups come next.

Then **write it to the dashboard**: `db_get` the document `fantasy/sleeper` on their artifact to get its version (it may not exist yet), then `db_write` with `op:"set"`, `path:"fantasy/sleeper"`, the JSON as `data`, and `ifVersion` when the document exists. Tell them in one or two lines what changed, for example "Week 15 is in: you're 2nd, facing X; tap any game for lineups."

### JSON shape (what the page reads)

```
{week, season, playoffStart, pulledAt(ms), user,
 myScore:{leagueId:pts}, oppScore:{leagueId:pts},
 leagues:[{id, name, short, teams, me(roster_id), type, note, slots[],
   starters:[{id,n,pos,tm,pts?}], bench:[...], benchMore, ir:[...],
   standings:[[roster_id, team_name, display_name, wins, losses, pf]],
   opp:{rid, team, user}, oppStarters:[...],
   matchups:[{a,b,pa,pb}], lineups:{"roster_id":["Name|POS|TEAM", ...]}}]}
```

## Lineup help

When they ask who to start, use **usage data** (snap share, target share, red-zone work, team pace) and current injury news, not Sleeper's projections. Give one top call plus 2–3 ranked backups so they have fallbacks. Check news with web search first; player data on Sleeper's stats pages can be days old.

## Rules

- Never ask for their Sleeper password. The API is public and read-only, and only the username is needed.
- Scores are a snapshot from the last refresh. Say how old the data is when it matters (game day).
- The dashboard is private to its owner unless they share it.
