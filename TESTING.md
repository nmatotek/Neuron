# How Neuron is tested

Every change goes through the same layers, cheapest first. A change that pulls outside data (like
Sleeper) needs every layer; a change to layout or wording needs layers 1, 3 and 5.

| Layer | What it proves | Where |
|---|---|---|
| 1. Privacy | Nothing personal is in the repo or the built pages | `tools/privacy_scan.py` |
| 2. Same answer as the tool that already works | A new data path gives exactly the output of the old one, on invented data | `tests/web_sleeper.test.mjs` (browser pull vs `sleeper_pull.py`) |
| 3. The flow, on invented data | Set up, sync, reload, clear, bad input, service down, no crash | `tests/*.test.mjs` (jsdom), fixtures in `tests/fixtures/` |
| 4. Real data, live | The real service still sends the shape we read, and allows the call | `tests/live_sleeper.test.mjs`, CI step "Sleeper lets a github.io page call it" |
| 5. Real browsers at phone width | Chrome and Safari's engine (an iPhone), no sideways scroll, no page errors | `tests/layout.spec.mjs`, `tests/web.spec.mjs` |
| 6. Real leagues end to end | A real account syncs in both browsers and matches the old tool | CI step "Real leagues" (a public account, or the owner's with the `SLEEPER_USERNAME` secret) |
| 7. The owner's phone | The beta link on the owner's phone before anything is shared | beta link in the PR |

Rules for live and real-data checks: the repo and CI logs are public, so they print only counts and
pass/fail, take no screenshots, keep their output off uploaded results, and never write a username
or anyone's data to the repo.

Adding a new data source: copy the pattern. Make an invented fixture of its API, a parity test
against any existing tool, a flow test, a live shape check, and a real-browser run.
