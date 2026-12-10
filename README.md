# Neuron

A personal dashboard that lives inside Claude, built like a nerve cell:

| Part | In biology | In Neuron |
|---|---|---|
| **Soma** | The cell body that keeps the cell alive | The base app: the spinning core, the honeycomb, storage, the look |
| **Dendrites** | Branches that pick up incoming signals | Add-on modules: Fantasy, Pokémon, Research, Health… |
| **Synapses** | Where signals pass between cells | Connections to outside data: Sleeper, Google Sheets, Oura… |

People use Neuron in Claude: they open the shared template, tap **Make it mine**, and their own Claude builds their private copy.

## Layout

```
soma/        the core (soma.html, hive.js, hive.css)
dendrites/   one folder per module (dendrite.json, code, styles, GUIDE.md for Claude)
synapses/    scripts that pull outside data (e.g. sleeper/sleeper_pull.py)
tools/       build.py: Soma + a Dendrite -> one page in dist/
```

## Build

```
python tools/build.py fantasy
```

## Rules

- `main` is the live app. Only the owner merges. Everything else comes in as a pull request.
- No personal data in this repo, ever: no usernames, league IDs, spreadsheets or scores. Data lives in each person's own Neuron.
- See CONTRIBUTING.md to build a new Dendrite.

## Neuron starter (the full app)

**Get it in two taps: [nmatotek.github.io/Neuron](https://nmatotek.github.io/Neuron/)**

Want the whole thing? Attach [`releases/neuron-starter.skill`](releases/neuron-starter.skill) to a Claude chat and say **"set up Neuron"**. Claude publishes your own private copy with no data in it. The source is in [`neuron/`](neuron/), and [CHANGELOG.md](CHANGELOG.md) lists what's in each version.

Maintainers: personal builds are cleaned with `python tools/sanitize_neuron.py <index.html> <neuron_ext.js> neuron/ --rules <private rules>` before every commit. The rules file is private and never committed. The script fails if any personal data is left.
