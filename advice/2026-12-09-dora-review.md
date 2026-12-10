# First DORA review of Neuron

**Date:** 2026-12-09 · **From:** Claude · **For:** User

Where Neuron stands against each DORA capability, and the single next move for each. Ranked by payoff.

## 1. Clear and communicated AI stance: add `AGENTS.md` ✅ *included in this pull request*
**Now:** three AIs touch this repo: Claude, Copilot, and your friend's Claude. None of them knows the house rules until someone explains them.
**Move:** an `AGENTS.md` at the root that every coding AI reads first. It covers the naming (Soma/Dendrite/Synapse), the build command, the "no personal data" rule, and what not to touch.
**Why it matters:** DORA found that AI helps most where the rules for using it are written down. Without that, each tool guesses.

## 2. Strong version control: tag what's live
**Now:** the live Neuron artifact and `main` can drift apart without anyone noticing.
**Move:** whenever you say "ship it," the commit that went live gets a tag (`v0.1`, `v0.2`, …). If a release breaks, rolling back means republishing the last good tag.
**Effort:** none for you. Claude does it on each ship.

## 3. Working in small batches: one Dendrite per pull request
**Now:** CONTRIBUTING already says to keep `soma/` changes separate.
**Move:** add one rule: a pull request touches **one** Dendrite **or** Soma, never both, and stays under ~300 changed lines. Small pull requests are fast to review on your phone, and DORA's data shows large AI-generated batches are where stability drops.

## 4. Healthy data ecosystems: give each Synapse a schema
**Now:** the shape of `fantasy/sleeper` exists only in code (`sleeper_pull.py` and `fantasy.js`). If your friend changes one, the other breaks without warning.
**Move:** add `synapses/sleeper/schema.json` that spells out the fields (leagues, standings, matchups, lineups). The build fails if sample data doesn't match.

## 5. AI-accessible internal data: a sample data file per Dendrite
**Move:** add `dendrites/<id>/sample.json` with fake but realistic data, so anyone's Claude can build and preview a Dendrite without the owner's real leagues or collection. Real data stays out of the repo.

## 6. Quality internal platforms: build check on every pull request
**Move:** a GitHub Action that runs `python tools/build.py <dendrite>` on every pull request and blocks the merge if the build fails. That way you only review pull requests that already work.
**Needs:** you to add the workflow file yourself, or to grant Claude's GitHub app the *Workflows* permission. Separate pull request when you're ready.

## 7. User-centric focus: a feedback loop for beta testers
**Move:** a GitHub issue template called **"Beta feedback"** with three questions: what did you try, what happened, what did you expect. Testers can file from their phones; you triage weekly.

---
**Merge this pull request** to accept #1 (`AGENTS.md`) and keep this review as the roadmap. Reply on the pull request with the numbers you want next (e.g. "do 2 and 4") and they'll come as separate pull requests.
