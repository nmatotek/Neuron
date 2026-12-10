# Advice

Claude's suggestions for Neuron, sent as pull requests so User approves or rejects each one.

## How it works
- Each piece of advice lives on its own branch named `advice/<topic>-<nnn>`, and its pull request title starts with **[Advice]**.
- The pull request adds one note here: `advice/YYYY-MM-DD-<topic>.md`. If the advice has a ready-to-use change, the change goes in the same pull request.
- **Merge** = accepted. The note stays here as a record of what was decided.
- **Close without merging** = rejected. Add a comment saying why, so the same idea doesn't come back.
- **Request changes** = "close, but adjust it."

## Lens
The advice is measured against the DORA AI Capabilities Model from Google's DORA research (DevOps Research and Assessment). It names seven capabilities that decide whether AI-assisted work speeds a team up or just creates churn:

1. Clear and communicated AI stance
2. Healthy data ecosystems
3. AI-accessible internal data
4. Strong version control practices
5. Working in small batches
6. User-centric focus
7. Quality internal platforms

Every note says which capability it serves.

## Log
| Date | Note | Capability | Status |
|---|---|---|---|
| 2026-12-09 | [First review](2026-12-09-dora-review.md) | All seven | Proposed. Move 1 (`AGENTS.md`) is in this PR; move 6 (checks on every PR) shipped with v0.1.0-beta |
