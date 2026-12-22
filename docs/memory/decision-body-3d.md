---
name: decision-body-3d
type: decision
description: 2026-12-22: a 3D body at /exercises/body that people turn and tap; each muscle opens the exercises that mainly work it
updated: 2026-12-22
---

The owner chose a real 3D body over a tappable flat drawing (2026-12-22). It replaces the paused Blender plan in TASKS.md for this page; lesson pages keep the flat muscle map.

- **Model:** `apps/web/public/models/body.glb`, 2.3 MB, built by `apps/web/scripts/build-body.mjs` from Z-Anatomy (muscles, skin of the head, hands and feet, bones). No Blender. The script lists which model part belongs to which of the 17 muscles in the exercise data.
- **Look:** the owner asked for red muscles with fibres, white tendons, a six-pack, a skin head and a floor shadow (reference picture, 2026-12-22). The build bakes in the fibre direction, tendon fade and groove shading; `body-view.ts` draws them. Hover lights a muscle orange and names it; the picked one is volt.
- **Licence:** CC BY-SA 4.0. The page credits Z-Anatomy and BodyParts3D and offers our edited model under the same licence. Keep that line.
- **Code:** `body-view.ts` (three.js, loaded only on this page), `body-picker.tsx`, `muscleGroups` in `lib/exercises.ts`. The muscle is in the URL. The muscle buttons do the same without 3D, for keyboards, screen readers and phones without WebGL.
- **Turning only:** no zoom, and an up or down swipe still scrolls the page.
- **Source quirks:** the trapezius part names are swapped, and one side of every pair is mirrored inside out. The script handles both.
- **Wording:** "mainly work this muscle", because no exercise works only one.
- Not checked: a real phone. Builds on [[decision-reference-exercises]].
