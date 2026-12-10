# Changelog

All notable changes to Neuron. Versions follow [SemVer](https://semver.org/); `-beta` means not yet called stable.

## [0.1.0-beta] - 2026-12-10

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
