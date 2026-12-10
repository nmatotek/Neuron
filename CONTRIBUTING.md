# Building on Neuron

## How changes get in
1. Fork this repo, or make a branch if you have write access.
2. Make your change, run the checks (`python3 tools/build.py --all && python3 tools/privacy_scan.py && npm test`), add a line to `CHANGELOG.md`, and open a pull request against `main`.
3. CI runs the same checks plus a layout test at phone and desktop width.
4. A staging (beta) copy is published for the owner to try. Nothing reaches the live Neuron until the owner merges. The full process is in [AGENTS.md](AGENTS.md).

## Make a new Dendrite (tab)
1. Copy a small one, like `dendrites/proj/`, to `dendrites/<your-id>/`.
2. Edit `dendrite.json`: id, name, colour, description, the files to load, and the `capabilities` it needs (for example `{"sample":{}}` to ask Claude, or an `mcp` server and tool to read).
3. In your JS, register the tab with `dendrite({ id, name, color, keys, sample, sources, render, bind, refresh, stat, items, openItem })`. Read data with `get(key)` and save with `put(key, value)`; both keep each person's data private and handle sample mode.
4. Lay it out the Neuron way: main view on top, `hood(...)` (Under the hood) below.
5. Give it an empty state (`emptyCard`) and a `sample` that is clearly invented.
6. Treat all data as text: escape it with `esc()` before it goes into HTML.
7. If Claude has to do something to fill the tab (pull data, set up a connector), write `GUIDE.md` with the steps. Assume a free Claude plan and include a web-fetch fallback.
8. Add the tab to an edition in `editions/`, run `python3 tools/build.py --all`, and open `dist/neuron-<edition>.html` to check it.

## Don'ts
- No personal data, API keys or tokens in commits.
- Don't change `soma/` in the same pull request as a Dendrite unless you have to; it affects every tab.
- No brand logos, and no claims that a grade, a payoff plan or a finding is certain.

## Labels

Every pull request is labeled automatically by the part of Neuron it changes (`soma`, `fantasy`, `cards`, `money`, `time`, `health`, `projects`, `research`, `synapse: sleeper`, `edition: public`, `privacy`, `get-neuron page`, `tests & CI`, `docs`). On GitHub, filter by label to see every change to one section. Anything labeled `privacy` needs an extra careful review.
