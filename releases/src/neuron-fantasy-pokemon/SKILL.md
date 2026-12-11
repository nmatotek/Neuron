---
name: neuron-fantasy-pokemon
description: Set up and run Neuron · Fantasy + Pokémon, a dashboard artifact for Sleeper fantasy football and Pokémon card collecting, built around a glowing neural orb. Use when the person asks to set up Neuron, "make it mine", refresh their Neuron or its fantasy data, or asks who to start this week from their Neuron.
---

# Neuron · Fantasy + Pokémon

Neuron is a personal dashboard that lives as a Claude artifact. Its home screen is a spinning neural orb, and it has two pages you swipe to: **Pokémon** (collection, grader, tracker tabs) and **Fantasy** (Sleeper leagues, projections, Who to Play). It ships with **no data**. Everything the person adds lives in their own artifact's private database.

Files:
- `assets/index.html` and `assets/neuron_ext.js`: the whole app. Publish both, keeping the file names.
- `scripts/sleeper_pull.py`: pulls a person's Sleeper fantasy leagues into the shape the Fantasy page reads.

## 1. Make it theirs (once)

1. **Publish** both asset files as the person's own artifact (publish from files if available): `index.html` and `neuron_ext.js`, title `Neuron · Fantasy + Pokémon`, icon `chart`.
2. **Declare capabilities** right after (read the declaration first, pass its version):
   `{"db":{"rules":[{"path":"","read":"owner","write":"owner"}]},"sample":{"images":true},"user":{}}`
   If they want their Google data in it, add `"mcp":{"servers":[{"server":"Google Sheets","tools":["get_values","get_spreadsheet","append_values"]},{"server":"Google Calendar","tools":["list_events"]}]}` (Sheets only is fine here). Only do this if the connector is connected.
3. **Personalize only what they ask for.** These constants start empty and are safe to fill in with an edit to the published files:
   - `index.html` → `const TRACKER=''`: the Google Sheet ID of their card collection tracker. 
   - `index.html` → `const FB_USER=''`: their Sleeper username (also save it in the db document `settings/profile`, field `sleeper`).
   - `index.html` → `const SELF_URL=''`: the link to their own copy (set it right after publishing). The **Sync with Sleeper** button puts it in the chat request, so the Claude that answers knows which Neuron to fill.
   - `index.html` → `const PROJECTS=[...]`: their projects as `[id, name, one-liner, status]`.
4. Send them the link. It's private to them until they share it.

Pages with no data show empty states. That's expected, not an error.

## Cards (Pokémon tab)

The Pokémon tab starts empty. Offer the person three ways to fill it: **import their list** (tap ⇪ Import your list and choose a CSV such as a Collectr export, or connect a Google Sheet by setting `TRACKER`), **add by hand** (+ Add a card), or **ask Claude** in the same sheet ("Charizard ex 199/165 PSA 10, paid $250"). Added cards are saved in the db collection `cards/` as `{id, n, set, num, r, g, q, p, sealed, created}`, and you can also write them there directly when the person lists cards in chat.

## 2. Fantasy refresh ("refresh my Neuron", "refresh projections")

The page can't reach outside sites, so Claude pulls the data and writes it to the db document `fantasy/sleeper` (`db_get` first for its version, then `db_write`).

On the page, the person saves their Sleeper username once, then taps **Sync with Sleeper**. That opens a Claude chat with the request filled in (username, which Neuron, where to save). The same steps are embedded in the page in `<script type="text/plain" id="fantasy-guide">`. The page shows the data the moment it lands; there's also a paste box for a `sleeper.json`.

**League data** (the core JSON): run `scripts/sleeper_pull.py <username> --out sleeper.json`. If the session can't reach `api.sleeper.app`, have the person run it on a laptop and attach the file, or rebuild it with web fetch from Sleeper's public endpoints (`/v1/user/{name}`, `/v1/state/nfl`, `/v1/user/{id}/leagues/nfl/{season}`, then each league's `/rosters`, `/users`, `/matchups/{week}`). Resolve player names with `https://api.sleeper.app/stats/nfl/player/{id}?season_type=regular&season={season}&grouping=season`, never the 3.7 MB players file.

**Who to Play** needs these extra fields merged into the same document. Without them, the section stays hidden:
- `projWeek`, `projAt`, `projSrc`, `proj: {playerId: [pts_ppr, opponentTeam]}` from `https://api.sleeper.app/projections/nfl/player/{id}?season_type=regular&season={season}&grouping=week`
- `factors: {week, at, src, vegas:{TEAM:[impliedTotal, spread]}, inj:{playerId:[status('Q'|'OUT'), note]}, use:{playerId:[gp, offSnaps, teamOffSnaps, passAtt, rushAtt, targets, rzRush, rzTargets, asOfLabel]}}`. Usage comes from the season stats endpoint above. Vegas comes from a current implied-team-totals page, injuries from a current injury report.
- `dvp: {week, src, QB:{DEF:ptsVsAvg}, RB:{...}, WR:{...}, TE:{...}}`: schedule-adjusted fantasy points each defense allows by position, above (+) or below (−) league average.

Pull data for the person's starters, bench and opponent's starters. Say how old any source is.

## 3. How the Neuron formula works (to explain it)

It starts from Sleeper's projection and moves it up to ±20%: opportunity 44% (touches or targets per game, snap share, red-zone looks), Vegas team total 28%, game script 16%, matchup 12%. Each factor is rated 0–100, where 50 means no change. Questionable players lose 15%. Out, IR and bye players count 0. The page then compares the person's lineup with Neuron's best lineup and either confirms it ("✓ Neuron agrees") or shows the swaps.

When asked who to start: give one top call plus 2–3 ranked backups, check injury news with web search first, and never present projections as certain.

## Rules

- Never ask for passwords. Sleeper's API is public, so only a username is needed.
- Never put one person's data into another person's Neuron or into this skill.
- Data is a snapshot from the last refresh. Say when it's stale on game day.
