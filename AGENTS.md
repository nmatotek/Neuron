# AGENTS.md: rules for any AI working on Neuron

Read this first. It applies to Claude, GitHub Copilot, and anyone else's assistant.

## What Neuron is
A life dashboard published as a single-page Claude artifact.
- **Soma** (`soma/`): the core page and the hive animation. Shared by every edition. Change it rarely.
- **Dendrites** (`dendrites/<id>/`): add-on modules (Fantasy, Pokémon, …). Each one has a `dendrite.json`, JS, CSS and a `GUIDE.md`.
- **Synapses** (`synapses/<source>/`): scripts that pull outside data (e.g. Sleeper) into the shape a Dendrite reads.
- **Ganglion**: one built edition, e.g. `dist/neuron-fantasy.html`.

## Build
```
python tools/build.py <dendrite-id>
```
Output goes to `dist/`, which is git-ignored. Never commit built files.

## Rules
1. **Owner:** @nmatotek is the only approver. Every change from anyone else goes through a pull request to `main`.
2. **Small batches:** a pull request changes one Dendrite **or** Soma, not both.
3. **No personal data:** no real league data, collections, finances, tokens or keys in commits. Use fake sample data.
4. **Escape everything:** treat all data as text and escape it before it goes into HTML.
5. **No outside network calls from the page.** Artifacts block them. Data comes in through Synapses (run by Claude or locally) and the artifact's database.
6. **Free-plan friendly:** every `GUIDE.md` must work for someone on a free Claude plan, including a fallback that uses web fetch.
7. **Advice** goes in `advice/` as a pull request titled `[Advice] …`. See `advice/README.md`.

## Shipping
Merging to `main` doesn't change the live artifact. User says "ship it," Claude publishes the build to the artifact and tags the commit (`vX.Y`).
