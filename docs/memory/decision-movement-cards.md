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

## Build status (2026-12-09)
- **M0:** the owner approved the 5 cards ("cards approved"). The text is in `docs/plans/boxing-cards-content.md`.
- **M1 (PR #113, merged):** `content_notes` and `content_faults`, the seed and the AI `coaching` column. The seed reads the approved text file, so nothing was copied by hand.
- **M2 (PR #115):** `CardSections` on the lesson and review pages, `checksFor(hasVideo)`, and the jab form-check link.
- **E2E:** a Playwright global setup publishes the 5 cards before the run, as the owner will after the push. A test that needs a card in review makes its own.
- **Next:** the owner says yes to `db push --remote`, then approves the 5 cards on `/review` at once (D2). After that: M3 hold mode, which needs the calibration clips.

## Owner delegates card text (2026-12-09)
The owner said: "stop asking me about cards to review, just put it, I trust you to make the right decision." So from now on Claude writes each card and publishes it in its seed migration (`status = 'published'`, no author, no reviewer). There is no owner text review and no `/review` step for Claude-written cards. The label stays "Reviewed by FitSphere". The owner can still send a card back later. The production push (`db push --remote`) still needs the owner's yes.
