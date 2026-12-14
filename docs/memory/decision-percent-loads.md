---
name: decision-percent-loads
type: decision
description: 2026-12-15: a coach sets a load as a percent of the athlete's best lift, the app turns it into kg, and both see best lifts
updated: 2026-12-15
---

# Percent loads and best lifts

First step of the tools per coach type ([[decision-coach-all-sports]]): strength and powerlifting. Gym and S&C programs can use it too. Migration `20270114000000_best_lifts.sql`.

- **Prescription:** a set exercise takes `load_pct` (30 to 100, whole) instead of `load_kg`, never both.
- **Best lift:** SQL `best_lifts(athlete, before)` holds the one rule, written in `docs/plans/m3-metrics.md`. The max the athlete entered counts, unless a heavier load was lifted since. Without one it is an Epley estimate from sets of 1 to 10 reps, shown as "About".
- **The plan in kg:** from the best lift up to yesterday, so today's sets do not move today's plan. It rounds down to 2.5 kg steps. Codex found that rounding to the nearest step could suggest more than the coach planned.
- **Who enters a max:** the athlete, in the workout. The coach reads it through `coach_can_read`. A coach's view counts only logs from their own programs, so an estimate can differ from the athlete's.
- The privacy policy names the best lifts an athlete enters. The data download includes them.
- **Live 2026-12-15** (#150): the migration went to production before the merge.
- Not built: a coach typing in the max, RPE targets, a peak week or meet-date planner, and loads that climb by themselves each week.

See [[programs]].
