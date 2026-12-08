---
name: decision-movement-cards
type: decision
description: 2026-12-09: knowledge goes into reviewed "movement cards" that feed lessons, the AI guide and the form check; boxing first
updated: 2026-12-09
---

The owner wants the app to teach every exercise and to correct form across boxing, gym, and strength and conditioning, and later other sports. Claude cannot be retrained. So the knowledge goes into structured **movement cards**. One card feeds 3 surfaces:
- the lesson page,
- the AI guide, which cites only published, non-sample lessons ([[decision-ai-grounding]]),
- the form check ([[decision-reference-exercises]]).

## Owner decisions (2026-12-09, final)
- **First round:** 5 boxing cards: stance, guard, jab, cross and slip. They replace the sample lessons with the same names.
- **Approver:** the owner. Claude drafts each card. The owner approves it in the existing `/review` flow. Cards load as `in_review`, and approval publishes them.
- **Storage:** the database. Structured faults go in a new table beside `content_items`. The migration reaches production only after the owner says yes.
- **Camera checks:** stance, guard, jab and cross. Slip has a card but no camera check, because one camera reads a few centimetres of head movement poorly. Stance and guard are holds, so they need a hold mode, not reps. Punches need the video read at about 30 frames a second.
- **Depth:** full cards. Each one has setup, steps, cues, 3 to 5 faults, drills, easier and harder versions, safety and a beginner dose. Each fault gives what it looks like, a cue and a fix.
- **Card text** is original. It is never copied from books or videos.

The spec is in `docs/plans/boxing-cards.md`.

## Spec decisions (2026-12-09, owner)
- **D1, label:** a card with no coach author shows "Reviewed by FitSphere", with the byline "Written by FitSphere · Reviewed by {name}". It never says "Coach-verified".
- **D4, calibration:** the owner films 3 good and 3 faulty clips per camera check. Only pose numbers are kept as test data, never video. M3 and M4 ship only when each check gets at least 5 of 6 clips right.
- **M0 outline approved:** Claude drafts the full text in `docs/plans/boxing-cards-content.md`.
- **Lesson learned:** an angle read from raw MediaPipe x and y is skewed on a tall video. Measure angles only after scaling x by width ÷ height (PR #111).
