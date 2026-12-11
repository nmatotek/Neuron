# Neuron roadmap

The owner steers from here. Every Claude session reads this and the [Agent mailbox](https://github.com/nmatotek/Neuron/issues/15) before starting work, and updates both when it stops.

## Now
- **Pick one public codebase.** `neuron/` (single file) or `soma/` + `dendrites/` (modular). Recommendation: modular, then port the single-file features one Dendrite per PR. *Needs the owner.*
- Confirm GitHub Pages is on (Settings → Pages → main → `/docs`). *Needs the owner.*
- Share the full public demo with "Anyone with the link". *Needs the owner.*

## Next
- Port to the chosen codebase: Research redesign, Fantasy (Neuron formula, Who to Play, lineup vs Neuron), card add.
- Tag `v1.0` once the public demos come from a merged build.
- Delete leftover branches: `fix-privacy`, `neuron-v1.0`, `test/protection`.

## Parked (only when the owner asks)
- Finance Dendrite (general use, Robinhood-style forecast, under-the-hood layout).
- Research glow-up ideas.
- Inspiration batch ideas.

## Decided
- Every tab gets its own layout: main view on top, Under the hood below.
- No personal data in the repo, ever. Privacy scan must pass.
- the owner is the only one who merges.
