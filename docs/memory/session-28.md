---
name: session-28
type: session
description: 2026-12-10: the whole-app design makeover, PRs #135 to #140, all merged and live
updated: 2026-12-10
date: 2026-12-10
pc: kritagya
---

Follows [[session-27]]. Touched: [[decision-makeover]], [[lesson-next-hidden-route]], [[design-system]], [[decision-form-check-roadmap]].

## Done
- Public pages: the taste-skill gate on For coaches, Find a coach, Nutrition and a coach profile; moments loaded after hydration (#135, #136).
- Athlete app and account pages: Today in an ink band with a volt week ring, Progress in a rounded ink panel, a rounded session player (#138).
- Coach area: the dashboard in an ink band with volt stats and adherence bars; the program builder with rounded sessions (#139).
- Admin: the shared codemod on all four pages (#140).
- Better stand-in photos: a coach on pads and a lifter at the rack (#141).
- Form check Phase 1, "Trust" (#142): real frame times, abstain on gaps, rep guards, setup check, one fix first, admin test-clip fixtures. [[decision-form-check-roadmap]]
- Every PR merged on the owner's "merge", with green CI on its head commit. Main deploys to https://fit-sphere-xi.vercel.app.

## Bugs and errors
- #136 put headings under the fixed header after a client-side move. Fixed in #137 with a regression test. [[lesson-next-hidden-route]]
- The program builder was about 2,100px taller than its content: sr-only labels in the scrolling library list. Fixed in #139.
- Local e2e only: Ask AI tests fail once the local database hits the daily AI cap, and `reports.spec.ts` fails on reports left from earlier runs. Both pass in CI on a fresh database.

## Needs you
- Replace the stand-in photos `gym-dumbbell.webp` and `coach-notes.webp`.
- Look at Today and the coach dashboard on your phone.
- Form check Phase 1 is now unblocked: paste the prompt at the end of `docs/plans/form-check-roadmap.md`.

## Next
- Optional: split the coach profile into screen-sized sections (its gate ended OPEN 29).
- Form check Phase 1.
