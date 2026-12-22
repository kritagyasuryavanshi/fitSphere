---
name: decision-body-3d
type: decision
description: 2026-12-22: a 3D body at /exercises/body that people turn and tap; each muscle opens the exercises that mainly work it
updated: 2026-12-23
---

The owner chose a real 3D body over a tappable flat drawing (2026-12-22). It replaces the paused Blender plan in TASKS.md for this page; lesson pages keep the flat muscle map.

- **Model:** `apps/web/public/models/body.glb`, 3.1 MB, built by `apps/web/scripts/build-body.mjs` from Z-Anatomy (muscles, skin of the head, hands and feet, bones). No Blender. The script lists which model part belongs to which of the 17 muscles in the exercise data.
- **Look:** the owner asked for red muscles with fibres, white tendons, a six-pack, skin on the face and a floor shadow (reference picture, 2026-12-22). The build bakes in the fibre direction, tendon fade and groove shading; `body-view.ts` draws them. Hover lights a muscle orange and names it; the picked one is volt and the rest of its group a darker green.
- **Gym names:** the owner found the anatomy names confusing for beginners (2026-12-22). The body says side delt, rear delt, upper chest, quads. Parts that share a gym name light up together; the list is `gymNames` in the build script. All three trapezius parts are "Traps"; the mid and lower ones show middle back exercises (`trainedBy`), because rows work them. 33 position checks (front and back, inner and outer, upper and lower) matched the names.
- **Every small muscle:** the owner asked for it (2026-12-22). Each named muscle is its own part. Outer, Middle and Deep take layers away; the build works out the layer from what is visible. Left out: muscles inside the eye socket, mouth, throat and pelvis, the diaphragm, the innermost chest-wall muscles, and the platysma, a thin sheet that would cover the neck. Muscles that no listed exercise mainly works show only their name.
- **Where it is (owner, 2026-12-22):** its own page, a banner on `/exercises`, a picture section on the home page and a footer link. Those use a still picture (`public/images/body-3d.webp`, from the same model), so only the body page loads the 3 MB. Not in the top menu, Today or the workout screen.
- **Exercises per part (owner, 2026-12-22):** tapping a part shows exercises that aim at that part, best first (upper chest = incline work), and each card names the other muscles it works. The database only says "chest", so the picks are hand-tagged in `apps/web/src/lib/exercise-parts.ts`, by angle and movement. No coach has checked them yet, and the page says so. Order: most direct and simple first; no stretches, foam rolling, expert lifts in the first six, or weighted neck work (Codex review, 2026-12-22). `MAIN_FIX` there corrects three wrong main muscles in the database. The exercise list, its muscle filter and the exercise pages use the same tags. A new part name on the model needs a line there, or it falls back to its whole muscle.
- **Corrected steps (2026-12-23):** some of the database's own steps were wrong or risky, such as a hip adduction that described the opposite movement. `STEP_FIX` rewrites them, and the exercise page says so. `ONLY_HELPS` marks a database main muscle that only helps. Lower back has no heavy deadlifts. Wall Toe Raise (`OURS` in `exercises.ts`) is ours, because the database has no simple shin exercise; it has no photo yet.
- **Links (2026-12-23):** the muscle, part and layer are all in the URL. `choice.ts` lists the model's other names; a test compares it with `body.glb`, so a new model name must be added there. A layer that hides the picked muscle clears the pick. Middle back opens the Middle layer, where the rhomboids are.
- **Licence:** CC BY-SA 4.0. The page credits Z-Anatomy and BodyParts3D and offers our edited model under the same licence. Keep that line.
- **Code:** `body-view.ts` (three.js, loaded only on this page), `body-picker.tsx`, `muscleGroups` in `lib/exercises.ts`. The muscle buttons do the same without 3D, for keyboards, screen readers and phones without WebGL.
- **Turning only:** no zoom, and an up or down swipe still scrolls the page.
- **Source quirks:** the trapezius part names are swapped, and one side of every pair is mirrored inside out. The script handles both.
- **Wording:** "mainly work this muscle", because no exercise works only one.
- Not checked: a real phone. Builds on [[decision-reference-exercises]].
