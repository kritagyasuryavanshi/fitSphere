---
name: decision-form-check-more
type: decision
description: 2026-12-09: 9 more form-check movements, hidden from athletes until the owner's calibration clips pass
updated: 2026-12-09
---

# Form check: more movements

The owner chose all four sets (hinge, punches, upper body, hold mode) and "build now, film later" on 2026-12-09, and approved the plan in `docs/plans/form-check-more-movements.md`.

- Rule D4 from [[decision-movement-cards]] holds: a movement goes live only after 5 of 6 real clips are right. Until then admins alone see it, tagged "Not calibrated".
- No database change. One PR per milestone, M1 to M6. One Codex review of the final diff.
- Go-live per movement: the owner films on `/form-check/calibrate`, then Claude sets `calibrated: true`.
- Builds on [[decision-reference-exercises]].
- Next steps: [[decision-form-check-roadmap]].

## Built (2026-12-09)
- PR #127: the calibration gate (`movementsFor`, `calibrated`, `camera`) and the hinge set.
- PR #128: cross, lead hook, dumbbell row, bicep curl, hold mode (plank, stance and guard), and `/form-check/calibrate`.
- Codex reviewed the whole diff once: one finding (glute bridge arch on good form), rejected with the arithmetic: the test pose's hip lies exactly on the line.
- All 9 are `calibrated: false`. To switch one on: set `calibrated: true` in `apps/web/src/lib/form-check.ts`, and update the `movementFor` test if its slugs are checked there.
- Lesson: on this repo, never run `prettier --write` on a whole file. Many files are not Prettier-formatted, so it rewrites hundreds of lines. Edit in place instead.
