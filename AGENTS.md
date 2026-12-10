# Working on Neuron (for Claude and other agents)

Neuron is used by real people on their phones. Nothing changes for them until the owner has tried it.

## Test first, every time

1. **Branch.** Never commit to `main`.
2. **Pull request with green checks.** CI runs the build, the privacy scan, the smoke tests and the layout tests. Don't ask for review while a check is red, and never skip or weaken a test to get green.
3. **Staging (beta) artifact.** Build with `python3 tools/build.py <edition> --beta` and publish it as a separate private artifact. Put its link in the PR under "Staging links" so the owner can try it on their phone.
4. **The owner merges.** Agents never merge to `main`.
5. **Only then publish** to the owner's live Neuron or to the shared editions, from the merged build. Never edit a live artifact directly, and never change who an artifact is shared with.

## Privacy

- No personal data in commits, PR text or built pages. `tools/privacy_scan.py` must pass.
- The denylist (`tools/privacy_denylist.json`) holds only salted hashes. To add a term, run `python3 tools/privacy_scan.py --add "term"` and paste the hash. Never commit the plain term.
- Sample data is invented. Use `example.com` for links and made-up names.
- Each person's data lives in their own artifact storage under `data/users/<their id>/`. Never read or write anyone else's.

## Design rules

- Every tab has its own layout: the main view on top, **Under the hood** below (assumptions, raw tables, method).
- Every tab works with no data: an empty state that says what to add and how, plus an optional sample.
- One colour per tab; the core and honeycomb use the same colours.
- Neuron refreshes only when it's opened or the person taps Refresh. No background polling.
- Keep the disclaimers: grades are estimates, Money is not financial advice, research must be checked against sources. No brand logos.

## Changelog and versions

Add a line to `CHANGELOG.md` in every PR. Versions follow SemVer with a `-beta` suffix until the owner calls it stable; `VERSION` holds the current one.
