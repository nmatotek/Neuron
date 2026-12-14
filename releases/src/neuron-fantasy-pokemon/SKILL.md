---
name: neuron-fantasy-pokemon
description: Set up, update and run Neuron · Fantasy + Pokémon, a dashboard artifact for Sleeper fantasy football and Pokémon card collecting, built around a glowing neural orb. Use when the person asks to set up Neuron, "make it mine", "update my Neuron", refresh their Neuron or its fantasy data, wants a fantasy recap, or asks who to start this week from their Neuron.
---

# Neuron · Fantasy + Pokémon

Neuron is a personal dashboard that lives as a Claude artifact. Its home screen is a spinning neural orb, and it has two pages you swipe to: **Pokémon** (collection, grader, tracker tabs) and **Fantasy** (Sleeper leagues, projections, Who to Play, weekly recap). It ships with **no data**. Everything the person adds lives in their own artifact's private database.

Files:
- `assets/index.html`, `assets/neuron_ext.js` and `assets/thumb.jpg`: the whole app plus its link-preview picture. Publish all three, keeping the file names.
- `scripts/sleeper_pull.py`: pulls a person's Sleeper fantasy leagues into the shape the Fantasy page reads.

The person using this skill may not be technical. Do the work yourself, keep replies to a few short lines, and never ask them to run code.

## 1. Make it theirs (once)

1. **Publish** the three asset files as the person's own artifact (publish from files if available): `index.html`, `neuron_ext.js` and `thumb.jpg`, title `Neuron · Fantasy + Pokémon`, icon `chart`.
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

## 2. Update ("update my Neuron")

Their data lives in the artifact's database, not in the page files, so replacing the files keeps everything they saved.

1. **Find their Neuron**: their own artifact titled `Neuron · Fantasy + Pokémon` (use list_artifacts). Read its current `index.html` (read_artifact) and note its version badge (`F+P · vX.Y`) and the values of `TRACKER`, `FB_USER`, `SELF_URL` and `PROJECTS`.
2. **Get the newest files** in the shell, from the public repo (no GitHub account needed):
   `git clone --depth 1 https://github.com/nmatotek/neuron` and take `editions/fantasy-pokemon/index.html`, `neuron_ext.js` and `thumb.jpg`. If cloning is blocked, try `curl -fsSL https://raw.githubusercontent.com/nmatotek/neuron/main/editions/fantasy-pokemon/<file>` for each file.
3. **If GitHub can't be reached** (some plans only allow package downloads), use this skill's own `assets/` files instead. Never rebuild the files from web fetch: it returns summaries, not the exact files.
4. **Compare versions.** If the new badge matches theirs, tell them they're already up to date and stop.
5. **Carry over their settings**: put their values of `TRACKER`, `FB_USER`, `SELF_URL` and `PROJECTS` into the new `index.html` with exact replacements of those `const` lines.
6. **Publish over their same artifact** (its slug and current version as base_version), keeping the file names. Don't change who it's shared with. Re-declare capabilities only if theirs differ from step 1's declaration.
7. **Tell them in two lines**: the version they're on now, and what's new (from `CHANGELOG.md` in the repo, if you have it).

If you had to fall back to the skill's own files, say so in one line: for anything newer, they can ask the person who shared Neuron for a new skill file.

## Cards (Pokémon tab)

The Pokémon tab starts empty. Offer the person three ways to fill it: **import their list** (tap ⇪ Import your list and choose a CSV such as a Collectr export, or connect a Google Sheet by setting `TRACKER`), **add by hand** (+ Add a card), or **ask Claude** in the same sheet ("Charizard ex 199/165 PSA 10, paid $250"). Added cards are saved in the db collection `cards/` as `{id, n, set, num, r, g, q, p, sealed, created}`, and you can also write them there directly when the person lists cards in chat.

## 3. Fantasy refresh ("refresh my Neuron", "refresh Sleeper", "refresh projections")

The page can't reach outside sites, so Claude pulls the data and writes it to the db document `fantasy/sleeper` (`db_get` first for its version, then `db_write`).

On the page, the person saves their Sleeper username once, then taps **Refresh** or **Sync with Sleeper**. That opens a Claude chat with the request filled in (username, which Neuron, where to save). The same steps are embedded in the page in `<script type="text/plain" id="fantasy-guide">`. The page shows the data the moment it lands.

**League data** (the core JSON). Try these in order and stop at the first that works. Free Claude plans can't reach `api.sleeper.app` from the shell, so expect to land on step 2 or 3 there.
1. **Shell:** run `scripts/sleeper_pull.py <username> --out sleeper.json`.
2. **Web fetch** (works on every plan while web search is on): fetch the small public JSON endpoints one at a time: `https://api.sleeper.app/v1/user/{name}`, `/v1/state/nfl`, `/v1/user/{id}/leagues/nfl/{season}`, then each league's `/rosters`, `/users` and `/matchups/{week}` for the current week only. **Add a fresh query string to every URL** (for example `?t=` plus the current time): plain URLs often come back as stale stored copies with old scores. Resolve player names with `https://api.sleeper.app/stats/nfl/player/{id}?season_type=regular&season={season}&grouping=season`, never the 3.7 MB players file. Keep calls few, since they spend the person's usage.
3. **Screenshots** (no chat needed): if neither works, or web search is off, say so in one line and point them to Fantasy → Refresh → **Import screenshots**. They screenshot their Sleeper matchup and lineup, and the page reads them itself and saves `fantasy/sleeper`. A person can also paste a `sleeper.json` from step 1 run on a laptop.

Give every starter, bench player and opponent starter a `pts` field (points scored this week) when the week has started: the page shows actual points with the projection under them, and the recap uses bench points.

**Who to Play** needs these extra fields merged into the same document. Without them, the section stays hidden:
- `projWeek`, `projAt`, `projSrc`, `proj: {playerId: [pts_ppr, opponentTeam]}` from `https://api.sleeper.app/projections/nfl/player/{id}?season_type=regular&season={season}&grouping=week`
- `factors: {week, at, src, vegas:{TEAM:[impliedTotal, spread]}, inj:{playerId:[status('Q'|'OUT'), note]}, use:{playerId:[gp, offSnaps, teamOffSnaps, passAtt, rushAtt, targets, rzRush, rzTargets, asOfLabel]}}`. Usage comes from the season stats endpoint above. Vegas comes from a current implied-team-totals page, injuries from a current injury report.
- `dvp: {week, src, QB:{DEF:ptsVsAvg}, RB:{...}, WR:{...}, TE:{...}}`: schedule-adjusted fantasy points each defense allows by position, above (+) or below (−) league average.

Pull data for the person's starters, bench and opponent's starters. Say how old any source is.

## 4. Weekly recap

The Fantasy tab has a **Weekly recap** card. Its **New recap** button has Claude write one from the saved Sleeper data. When a week is over and you've just refreshed, you can also add one yourself: append a version to the db document `rtopics/fantasy-recaps` (create it if missing) as `{v, at, label: "Week N recap", summary, findings: [{claim, detail, confidence, check: false}], gaps}`. Cover, per league: the result, the biggest lineup call that could have gone better (a bench player who outscored a starter he could legally replace: FLEX = RB/WR/TE, SF = QB/RB/WR/TE), projected vs actual surprises, and what to watch next week. Use only real numbers from Sleeper.

## 5. How the Neuron formula works (to explain it)

It starts from Sleeper's projection and moves it up to ±20%: opportunity 44% (touches or targets per game, snap share, red-zone looks), Vegas team total 28%, game script 16%, matchup 12%. Each factor is rated 0–100, where 50 means no change. Questionable players lose 15%. Out, IR and bye players count 0. The page then compares the person's lineup with Neuron's best lineup and either confirms it ("✓ Neuron agrees") or shows the swaps.

When asked who to start: give one top call plus 2–3 ranked backups, check injury news with web search first, and never present projections as certain.

## Rules

- Never ask for passwords. Sleeper's API is public, so only a username is needed.
- Never put one person's data into another person's Neuron or into this skill.
- Data is a snapshot from the last refresh. Say when it's stale on game day.
- Updates only ever come from `github.com/nmatotek/neuron` (main branch) or this skill's own files.
