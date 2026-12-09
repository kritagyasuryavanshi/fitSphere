# Form check: more movements (2026-12-09)

The owner chose all four sets and "build now, film later". Rule D4 still holds: a movement goes live for athletes only after its check gets at least 5 of 6 real clips right (3 good, 3 with the fault). Until then only admins see it, marked "Not calibrated".

## Movements
| Set | Movement | Camera | Checks |
|---|---|---|---|
| Hinge | Romanian deadlift | side | back angle at the bottom; knees stay soft, no squat; full hip lockout |
| Hinge | Glute bridge | side | full hip extension at the top; no low-back arch past straight |
| Hinge | Kettlebell swing | side | hinge, not squat (knee angle); hips snap to straight; bell to chest height, not overhead |
| Punch | Cross | front | rear hip turns; rear arm reaches full extension; hand back to the chin |
| Punch | Lead hook | front | elbow near shoulder height; arm bent about 90 degrees; hand back to the chin |
| Upper | Dumbbell row | side | elbow pulled past the torso; torso stays still |
| Upper | Bicep curl | side | elbow stays by the side; no body swing; full range |
| Hold | Plank | side | hips in line: no sag, no pike; seconds held in line |
| Hold | Stance and guard | front | hands at chin height; elbows in; chin down; seconds held right |

## Milestones and done criteria
- **M1 Preview gate.** Each movement has `calibrated`. Athletes see only calibrated ones. Admins see all, with a "Not calibrated" tag. Done: unit test of the list per role; e2e: an athlete does not see the Romanian deadlift, an admin does.
- **M2 Hinge set.** Done: for each movement a synthetic good clip passes every rule, and one synthetic clip per fault fails that rule only.
- **M3 Punches.** Done: as M2. Cross and hook reuse the jab's front-view reading.
- **M4 Upper set.** Done: as M2.
- **M5 Hold mode.** A held position, no reps: the report gives seconds held in good position and names the first fault with its time. Done: synthetic tests for good, each fault, and "no hold found".
- **M6 Filming guide.** `/form-check/calibrate` for admins: per movement, what to film and which faults to fake. Done: the page lists all 9; e2e opens it as an admin.

Each milestone: `npm run verify` green, CI green on the PR head, merged. No migration. One Codex review of the final diff.

## Go-live, per movement (owner)
Film 6 clips on `/form-check/calibrate`, run each through the check as an admin. 5 of 6 right: tell Claude, who sets `calibrated: true`.
