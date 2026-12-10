# Neuron

A personal dashboard that lives inside Claude, built like a nerve cell:

| Part | In biology | In Neuron |
|---|---|---|
| **Soma** | The cell body that keeps the cell alive | The base app: the spinning core, the honeycomb, setup, storage, the look |
| **Dendrites** | Branches that pick up incoming signals | Tabs: Cards, Money, Time, Health, Projects, Research, Fantasy |
| **Synapses** | Where signals pass between cells | Connections to outside data: Google Calendar, Google Sheets, Sleeper |

Neuron ships as a Claude artifact. Someone opens a shared edition, taps **Make it mine**, and their own Claude builds a private copy that only they can see. Every copy starts empty, with a first-run setup (name, which tabs, where each tab's data comes from) and optional sample data that is clearly marked and never saved.

## Editions

| Edition | Tabs |
|---|---|
| **Neuron** (`full`) | Cards, Money, Time, Health, Projects, Research, Fantasy |
| **Neuron · Cards** (`cards`) | Cards (a card collection tracker and photo grader) and Research |
| **Neuron · Fantasy** (`fantasy`) | Fantasy football: matchups, lineups, projections, who to play |

Each edition is a file in `editions/`. They all build from the same Soma and Dendrites.

## Layout

```
soma/        the core: soma.html (shell), soma.js, soma.css, hive.js (honeycomb)
dendrites/   one folder per tab: dendrite.json, code, styles, GUIDE.md for Claude
synapses/    scripts that pull outside data (sleeper/sleeper_pull.py)
editions/    which tabs each edition has and its wording
tools/       build.py (Soma + Dendrites -> one page), privacy_scan.py
tests/       smoke tests (jsdom) and layout tests (Playwright, phone + desktop)
```

## Build and test

```
npm ci                                   # test tools only; the app itself has no dependencies
python3 tools/build.py --all             # shareable template pages -> dist/neuron-<edition>.html
python3 tools/build.py --all --live      # personal-copy pages     -> dist/neuron-<edition>-live.html
python3 tools/build.py --all --beta      # staging pages, titled "(beta)"
python3 tools/privacy_scan.py            # fails if any personal data is in the repo or dist/
npm test                                 # smoke tests: first run, empty tabs, sample data, private storage, PIN, refresh
npx playwright test                      # layout at 390px and 1280px (runs in CI)
```

GitHub Actions runs all of these on every pull request.

## Rules

- `main` is the live app. Only the owner merges. Every change comes in as a pull request with green checks and a staging link. See [AGENTS.md](AGENTS.md).
- No personal data in this repo, ever: no names, usernames, league or sheet IDs, balances, scores or private links. The privacy scan enforces this with a hashed denylist.
- Grades in the Cards tab are estimates, the Money tab is not financial advice, and research findings should be checked against their sources. Card names belong to their owners; Neuron shows no brand logos.
- See [CONTRIBUTING.md](CONTRIBUTING.md) to build a new Dendrite.

## Neuron starter (the full app)

**Get it in two taps: [nmatotek.github.io/Neuron](https://nmatotek.github.io/Neuron/)**

Pick a version, attach its file to a Claude chat, and say **"set up Neuron"**. Claude publishes your own private copy, with no data in it.

| Version | What's in it | File |
|---|---|---|
| **Neuron** (full) | Home, Pokémon, Money, Time, Health, Projects, Research, Fantasy | [`neuron-starter.skill`](releases/neuron-starter.skill) |
| **Neuron · Fantasy + Pokémon** | Home, Pokémon, Fantasy | [`neuron-fantasy-pokemon.skill`](releases/neuron-fantasy-pokemon.skill) |

The source is in [`neuron/`](neuron/) and [`editions/fantasy-pokemon/`](editions/fantasy-pokemon/), and [CHANGELOG.md](CHANGELOG.md) lists what's in each version.

### Your cards

The Pokémon tab starts empty. Fill it any of three ways:
- **Import your card list:** tap **⇪ Import your list** and choose a CSV, such as a Collectr export. You can also connect a Google Sheet.
- **Add by hand:** tap **+ Add a card** and fill in the name, set, number, grade, quantity and value.
- **Ask Claude:** in the same box, type something like *"Charizard ex 199/165 PSA 10, paid $250"*. Claude adds it for you.

Cards you add are saved privately in your own Neuron and count toward your totals right away.

Maintainers: personal builds are cleaned with `python tools/sanitize_neuron.py <index.html> <neuron_ext.js> neuron/ --rules <private rules>` before every commit. The rules file is private and never committed. The script fails if any personal data is left.
