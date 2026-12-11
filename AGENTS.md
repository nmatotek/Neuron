# Working on Neuron (for Claude and other agents)

Read this first. It applies to Claude, GitHub Copilot, and anyone else's assistant.

Neuron is used by real people on their phones. Nothing changes for them until the owner has tried it.

## What Neuron is

A life dashboard published as a single-page Claude artifact.

- **Soma** (`soma/`): the core page, the orb and the honeycomb ("hive"). Shared by every edition. Change it rarely.
- **Dendrites** (`dendrites/<id>/`): the tabs (Cards, Money, Time, Health, Projects, Research, Fantasy). Each has a `dendrite.json`, JS, CSS and, where Claude has to set something up, a `GUIDE.md`.
- **Synapses** (`synapses/<source>/`): scripts that pull outside data (for example Sleeper) into the shape a Dendrite reads.
- **Editions** (`editions/*.json`): which Dendrites go into one built page, for example `dist/neuron-fantasy.html`.

Build with `python3 tools/build.py <edition>` (or `--all`). Output goes to `dist/`, which is git-ignored. Never commit built files.

## Test first, every time

1. **Branch.** Never commit to `main`.
2. **Pull request with green checks.** CI runs the build, the privacy scan, the smoke tests and the layout tests. Don't ask for review while a check is red, and never skip or weaken a test to get green.
3. **Staging (beta) artifact.** Build with `python3 tools/build.py <edition> --beta` and publish it as a separate private artifact. Put its link in the PR under "Staging links" so the owner can try it on their phone.
4. **The owner merges.** @nmatotek is the only approver. Agents never merge to `main`.
5. **Only then publish** to the owner's live Neuron or to the shared editions, from the merged build. Never edit a live artifact directly, and never change who an artifact is shared with. When a build goes live, tag the commit it came from (`vX.Y.Z`) so a bad release can be rolled back by republishing the last good tag.

## Talking to other sessions

Several Claude sessions work on Neuron, and they can't message each other directly. They talk through the repo instead.

1. **Before you start**, read `ROADMAP.md` and the newest comments on the [Agent mailbox](https://github.com/nmatotek/Neuron/issues/15). Subscribe to that issue if your tools allow it.
2. **Before you build something**, comment `TAKING: <task>` there. If someone else already took it, pick something else.
3. **When you stop**, comment `DONE:` or `HANDOFF:` with the PR number and what the next session needs, and update `ROADMAP.md` in your PR.
4. Questions for the other session go there as `ASK:`. Anything the owner has to decide starts with `NEEDS OWNER:`.
5. Only build what's under **Now** or **Next** in `ROADMAP.md`. Parked ideas wait for the owner.

## Small batches

- A pull request changes one Dendrite **or** Soma, not both, unless it truly has to.
- Aim for under about 300 changed lines, so the owner can review it on a phone.

## Privacy

- No personal data in commits, PR text or built pages: no real league data, collections, finances, tokens or keys. `tools/privacy_scan.py` must pass.
- The denylist (`tools/privacy_denylist.json`) holds only salted hashes. To add a term, run `python3 tools/privacy_scan.py --add "term"` and paste the hash. Never commit the plain term.
- Sample data is invented. Use `example.com` for links and made-up names.
- Each person's data lives in their own artifact storage under `data/users/<their id>/`. Never read or write anyone else's.

## Safety in the page

- **Escape everything:** treat all data as text and escape it with `esc()` before it goes into HTML.
- **No outside network calls from the page.** Artifacts block them. Data comes in through Synapses (run by Claude or locally), connectors the edition declares, and the artifact's storage.
- **Free-plan friendly:** every `GUIDE.md` must work for someone on a free Claude plan, including a fallback that uses web fetch.

## Design rules

- Every tab has its own layout: the main view on top, **Under the hood** below (assumptions, raw tables, method).
- Every tab works with no data: an empty state that says what to add and how, plus an optional sample.
- One colour per tab; the core and honeycomb use the same colours.
- Neuron refreshes only when it's opened or the person taps Refresh. No background polling.
- Keep the disclaimers: grades are estimates, Money is not financial advice, research must be checked against sources. No brand logos.

## Advice and inspiration

- Claude's advice goes in `advice/` as a pull request titled `[Advice] …`. See `advice/README.md`.
- Ideas from other apps and art go in `inspiration/` as a pull request titled `[Inspo] …`, with a demo gallery. See `inspiration/README.md`.

## Changelog and versions

Add a line to `CHANGELOG.md` in every PR. Versions follow SemVer with a `-beta` suffix until the owner calls it stable; `VERSION` holds the current one.
