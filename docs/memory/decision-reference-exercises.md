---
name: decision-reference-exercises
type: decision
description: 2026-12-08: a Reference tier of 875 exercises from free-exercise-db, and an on-phone AI form check (no uploads)
updated: 2026-12-08
---

The owner asked for "all the exercises" and an AI form check on uploaded videos ([[session-24]]). The owner chose both recommended options.

## Reference tier (built in [[session-24]])
- **Source:** free-exercise-db (Unlicense, public domain), pinned to commit `1932bd8`. 880 entries; 5 without steps are dropped, so 875 show.
- **Static file, not a table:** `apps/web/src/data/free-exercise-db.json`, read by `apps/web/src/lib/exercises.ts`. No migration, no production database change. Move it to a table when people save or log reference exercises, or coaches edit them (the `shortcut:` comment says so).
- **Pages:** `/exercises` (search, muscle, equipment and level filters, 48 per page) and `/exercises/[slug]` (two photos, steps, muscle map). The Learn hub links to it.
- **Labelled "Reference",** apart from coach-checked lessons. The AI guide never cites them, because it reads `content_items` only. This keeps the rule that a coach reviews every lesson.
- **Photos** load from jsDelivr, `unoptimized`, so 875 outside photos do not use up the Vercel image quota.

## AI form check (next)
- **On the phone, not an upload:** MediaPipe Pose in the browser, plus angle rules per movement. The video never leaves the phone: no storage cost, no third party, no body videos to guard.
- **Why not an upload to an AI video model:** cost per video, the free tier may train on user videos, a confident wrong answer is an injury risk, and stored body videos need the lawyer (M6-02).
- **First 6 movements:** squat, deadlift, push-up, overhead press, lunge, jab. Labelled "AI check, not a coach."
