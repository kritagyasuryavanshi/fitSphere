---
name: decision-redesign-home
type: decision
description: 2026-12-08: home and /for-coaches redesign: real app screenshots, picture tiles, no 3-up rows, coach list hidden under 3 coaches
updated: 2026-12-08
---

The owner chose the redesign over quick wins and said "go with what will make this website best" ([[session-23]]). Plan: https://claude.ai/artifact/NtdCTfFHJ5ki9Cpa8hUtps

- **App screens are real screenshots,** not drawn mocks. `apps/web/e2e/app-shots.spec.ts` seeds sample data and saves 6 JPEGs to `public/images/app/`. It runs only with `SHOTS=1 npx playwright test app-shots --project=phone`. Retake them when Today, the player, progress or the coach screens change.
- **Each shot is labelled** "Example screen(s) with sample data" (the "nothing invented" rule of the landing page).
- **Lesson tile picture,** best first: the YouTube frame, then the muscle map, then a sport photo (`components/lesson-picture.tsx`). Home and the library share it.
- **The home coach list shows only with 3 or more live coaches.** One demo card read as an empty marketplace. A volt "Coach? See who trained." band takes its place.
- **The home carousel is gone;** `OfferCarousel` stays on /learn.
- Type scale constants live in `components/type.ts`. The look stays Fight Camp: [[decision-fight-camp]], [[design-system]].
- **Muscle map art (2026-12-08):** the drawn ellipses were replaced by real anatomy from react-muscle-highlighter 1.2.0 (MIT; the notice is inside the file). The paths live once in `public/images/muscles.svg` (front and back symbols, cropped to the body); `components/muscle-map.tsx` draws them with `<use>` and colours parts with CSS variables. Main muscle in bright red (#e5142a, owner asked for a striking colour; black read as "off"), others in volt. The id-to-part map is unit tested. To regenerate, read the package's `dist/esm/assets/bodyFront.js` and `bodyBack.js`; one `path` per part, `fill="var(--<part>,#dcdcdc)"`.
