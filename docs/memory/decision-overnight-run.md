---
name: decision-overnight-run
type: decision
description: 2026-12-09: rules for the overnight run of new-user path M4 to M7 (no production push, merge only PRs without a migration)
updated: 2026-12-09
---

# Overnight run rules (owner, 2026-12-09)

The owner said: work all night on the new-user path, use the recommended setting for every choice, and do not stop to ask.

- Build M4 to M7 of `docs/plans/new-user-path.md` in order, one branch and one PR each. Test first for logic.
- Write all lesson, guide and plan text yourself (card approval is delegated: `decision-movement-cards.md`).
- Merge a PR when CI is green **only if it has no migration**. A PR with a migration stays open with green CI, because merging deploys code that would read schema missing on production.
- Never run `db push --remote`, change secrets or env vars, or spend money. List each such item in `docs/memory/overnight.md` for the owner's morning yes.
- M5 (AI): Gemini free tier, D1 guards, then a Codex adversarial review before the PR.
- A step that fails 3 times goes in `overnight.md` as blocked, then move on.
- End with the session-end memory routine (`CLAUDE.md`).
