---
name: decision-home-finder
type: decision
description: 2026-12-14: the home page starts from what a new visitor wants to do (finder, sport, first lessons, app, questions), and the site gets its first SEO base
updated: 2026-12-14
---

The owner said the home page confuses a new user, and asked for a page where a newcomer finds everything, the best SEO, and references from other sites. Builds on [[decision-new-user-path]] and [[feedback-akash-home]].

## Page order
1. Hero: what FitSphere is ("Learn boxing and gym training, step by step") and one main button, "New? Start here". No claim about "real coaches" while fewer than three are live.
2. Finder (`components/home-finder.tsx`): a search box and six tasks that cover every public area.
3. Pick your sport. 4. Easy first lessons: the start of the skill path, reviewed lessons only. 5. The app. 6. Common questions, with the invite-only beta said plainly. 7. For coaches.
- The separate S&C section is gone: the sport card and a first lesson cover it.

## References
- ExpertBoxing: the headline is "Learn How to Box", then a "Start Here" list. DAREBEE: "New? Start Here!". Nerd Fitness: "Start Here". Hevy and Freeletics name the product's job in the title.
- NN/g: say what the site does, and show clear starting points for the main tasks.

## SEO base
- Before: no sitemap, no robots.txt, no canonical links, no share picture, and the home title was "FitSphere".
- Now: all of those, a title and description per page, WebSite data on home and breadcrumbs on lessons and exercises. `lib/site.ts` holds the address from `NEXT_PUBLIC_SITE_URL`.
- Sample lessons are `noindex` and not in the sitemap. They return once a coach replaces them.
- Site search also finds the exercise list (875 entries), not only lessons.

## Limits
- A `vercel.app` address ranks poorly and moving later costs a re-index. Buy the domain before any SEO push, set `NEXT_PUBLIC_SITE_URL`, then add the site to Google Search Console.
- The exercise texts come from a public data set ([[decision-reference-exercises]]), so other sites have the same words. Own lessons and videos are what can rank.
- Sign-up is invite only, so a visitor from Google cannot join yet.

Hub: [[design-system]].
