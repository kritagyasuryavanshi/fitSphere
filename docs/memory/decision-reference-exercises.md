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

## AI form check (built in [[session-24]])
- **On the phone, not an upload:** MediaPipe Pose (`@mediapipe/tasks-vision` 1.3.0) runs in the browser at `/form-check`. The video never leaves the phone: no storage cost, no third party, no body videos to guard.
- **Why not an upload to an AI video model:** cost per video, the free tier may train on user videos, a confident wrong answer is an injury risk, and stored body videos need the lawyer (M6-02).
- **Movements:** squat, deadlift, push-up, overhead press, lunge, jab. Labelled "AI check, not a coach." Exercise pages for 15 matching exercises link to it (`movements[].slugs` in `lib/form-check.ts`), and so does the Learn hub.
- **Rules** are pure code in `apps/web/src/lib/form-check.ts`, unit tested with fake poses (20 tests). A rep leaves a rest zone, reaches a work zone and comes back; each rule names how many reps failed, and "Show me" seeks to the worst one.
- **Every movement is filmed side on.** Codex found that a jab filmed facing the camera foreshortens and would read as short. The rear-hand rule skips reps where the model cannot see that hand.
- **Model and WASM** load from Google's model store (5.8 MB, lite model) and jsDelivr, pinned. GPU first, CPU if that fails. 10 frames per second, first 60 seconds only.
- **Tested for real** on clips made from the dataset's squat and push-up photos: 3 of 3 reps found, rules pass. Not yet tested on a real phone video with a fault in it.
