# Changelog

## v1.0 — 2026-12-10 · Neuron starter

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
