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
