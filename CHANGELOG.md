# Changelog

All notable changes to Neuron. Versions follow [SemVer](https://semver.org/); `-beta` means not yet called stable.

## [Unreleased]

### Added
- Fantasy + Pokémon v1.1: actual points with the projection under them (green if beat, red if missed), and projected totals under the live score.
- Fantasy + Pokémon v1.1: Weekly recap card. Claude writes what could have gone better (bench points left, projected vs actual) and what to watch next week, saved as a Research topic.
- Fantasy + Pokémon v1.1: Import screenshots for free plans. Snap your Sleeper matchup and lineup and the page reads them itself.
- Skill: "update my Neuron" pulls the newest edition from this repo and keeps the person's data and settings; falls back to the skill's own files when GitHub is blocked.
- Skill and fantasy guide: free-plan order (shell, then web fetch with a cache-busting query string, then screenshots), plus the link-preview picture (`thumb.jpg`, original art).

### Changed
- Fantasy + Pokémon v1.1: tab switches stay smooth (heavy work waits until the page lands). Wording: grades are a "better estimate", and the PIN lock asks for a PIN, not a password.
- `LICENSE`: MIT. Free to use, as-is, no warranty.
- Get Neuron page: a footer that says it's as-is with no warranty, that grades and Who to Play are estimates, that your data stays in your own artifact, and that Neuron isn't affiliated with Anthropic, Sleeper, Collectr, Nintendo or The Pokémon Company.
- Fantasy + Pokémon: the same short note at the bottom of Home, added by `tools/build_edition.py` so every rebuild keeps it.
- `advice/`: Claude's suggestions arrive as `[Advice]` pull requests. The first note is a DORA review with seven moves, ranked by payoff.
- `AGENTS.md`: folded in the review's house rules (what Soma, Dendrites and Synapses are, small batches, escaping data, no network calls from the page, free-plan guides, tagging what goes live) alongside the test-first flow.

### Removed
- The full Neuron download (`releases/neuron-starter.skill`) and its option on the Get Neuron page. Only **Fantasy + Pokémon** (Home, Pokémon, Fantasy) is shared for now. The other tabs stay in the source.

### Fixed
- Privacy: the public pages named a real fantasy league and a real lender, and showed a real loan rate, in hidden Money and Basketball text. Replaced with generic wording, and both names are now on the hashed denylist so the privacy scan blocks them.
- Fantasy + Pokémon on phones: "NEURON" no longer overlaps the version badge; the badge drops its "PUBLIC ·" prefix on narrow screens.
- Sleeper sync on the public v1.0 pages (Neuron · Public, Fantasy + Pokémon, and both .skill downloads) no longer says "Sync failed". The page used to call Sleeper itself, which Claude pages block on every device. Now you save your Sleeper username once, tap **Sync with Sleeper**, and a Claude chat opens with the request filled in; Claude pulls your leagues and they appear on the page as soon as it saves them. Copy request, Paste data and Clear Sleeper data are there as backups. `tools/sanitize_neuron.py` applies the same fix to every future public build (`tools/sleeper_sync_patch.py`), and `tests/v1_sleeper.test.mjs` checks it in CI.
- Neuron · Fantasy (and the Fantasy tab in Starter): **Sync with Sleeper** is now one tap that opens Claude with the request, instead of copy and paste.
- Sleeper sync on the v1.0 pages: if your leagues were pasted in without a username, **Sync with Sleeper** now asks for your username first instead of sending Claude a request with a blank one. Copy request and the ⟳ Refresh sheet do the same.
- Inspiration batch 001: fixed the broken gallery link, swapped real-looking league records and a personal project name for invented samples, renamed the Pokémon tab to Cards, and filled in the missing "What it does there" lines.

## [0.1.1-beta] - 2026-12-10

### Fixed
- Neuron · Fantasy no longer shows "missing requirements": the build now leaves out the core's calls for connectors and Claude requests when an edition doesn't use them, and fails if a page asks for anything it doesn't declare.

## [1.0] - 2026-12-10 · Neuron starter (single-file build in `neuron/`)

The first full Neuron, with every feature and none of the owner's data. Built with `python tools/sanitize_neuron.py`, which refuses to write if anything personal survives.

**What's in it**
- **Soma:** the glowing neural orb, the honeycomb ("hive") view with categories, themes, and the PIN lock for money values.
- **Navigation fix:** long jumps fade straight to the page instead of flying through every page in between. Taps land on the right item, and "Open →" in the hive scrolls to and glows the exact item.
- **Research:** a daily "Today's dig", briefs you swipe through with confidence meters and source chips, a knowledge map, side-by-side compare, fading of stale topics with one-tap refresh, link capture, and the DORA method under the hood.
- **Fantasy (Sleeper):** projections, a projected win/loss bar, head-to-head with matchup colors, and **Who to Play**:
  - the **Neuron formula** (Sleeper projection ± up to 20% from opportunity 44%, Vegas 28%, script 16%, matchup 12%)
  - your lineup vs Neuron's, with "✓ Neuron agrees" when they match
  - a top call plus backups, the biggest disagreements with Sleeper, and a tap-in breakdown for every player
- **Money, Time, Health, Projects, Pokémon:** all pages, starting empty.

**Get it**
- `neuron/`: the two files to publish as an artifact.
- `editions/fantasy-pokemon/` and `releases/neuron-fantasy-pokemon.skill`: **Neuron · Fantasy + Pokémon**, with just those two pages. Built with `python tools/build_edition.py`.
- `releases/neuron-starter.skill`: attach it to Claude and say "set up Neuron". Claude publishes your own private copy.

## [0.1.0-beta] - 2026-12-10 · Standalone modular build (`soma/` + `dendrites/`)

### Added
- Standalone Neuron with no personal data: every copy starts empty and keeps its data private to the person using it.
- First-run setup: your name, which tabs to turn on, and where each tab's data comes from. Optional sample data in every tab, clearly marked and never saved.
- Seven tabs on one Soma: Cards (collection tracker and photo grader), Money (debt payoff planner with PIN lock), Time (next 7 days, Google Calendar or manual), Health (pasted summaries or a daily log), Projects (idea vault and said-vs-done), Research (8-step method, sources and next questions), Fantasy (matchups, projections, who to play).
- Three editions: Neuron (all tabs), Neuron · Cards (Cards + Research) and Neuron · Fantasy.
- "Make it mine" on every shared edition: one tap asks the person's own Claude to make their private copy.
- `tools/build.py` builds every edition (`--all`), personal copies (`--live`) and staging copies (`--beta`).
- Checks: a privacy scan with a hashed denylist, smoke tests for first run, empty states, sample data, private storage, PIN and refresh, layout tests at phone and desktop width, and GitHub Actions CI.
- AGENTS.md with the test-first process, and an updated CONTRIBUTING guide.

### Changed
- The honeycomb now opens the right item in any tab when you tap its bubble.
