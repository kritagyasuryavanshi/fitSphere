---
name: feedback-akash-home
type: decision
description: 2026-12-14: Akash's WhatsApp feedback on the phone home page (wrong phone design, confusing lesson tiles) and the fix
updated: 2026-12-14
---

Akash looked at the live home page on a phone and marked two places. The owner passed the messages on.

- **"Wrong phone design":** `PhoneShot` had a fixed 38 px corner and 9 px border. At 113 px wide the mockups became pills and cut off the logo and the outer tabs. The frame is now sized in `cqw`, so it keeps its shape at any width. The app screenshots were older than [[decision-makeover]], so they were retaken (`SHOTS=1`, `e2e/app-shots.spec.ts`).
- **"Very confusing":** the section showed the first two titles in A to Z order (cool-down, warm-up), both on a dark, empty crop of one glove photo. It now starts with the first steps of the skill path (Stance, Guard). Every boxing tile, the library's too, keeps a person in the frame, in colour.

Rule: a tile photo must read at 170 px wide. Still true: boxing has three stock photos for all its lessons; real per-lesson videos would fix that. Only two of Akash's messages were fully visible; a third, on the footer, was cut off.

Hub: [[design-system]].
