---
name: session-27
type: session
description: 2026-12-09: the owner said yes; 5 migrations pushed to production and PRs #120 to #123 merged
updated: 2026-12-09
date: 2026-12-09
pc: kritagya
---

Follows [[session-26]]. Touched: [[overnight]], [[decision-new-user-path]], [[decision-form-check-more]].

## Done
- Tested all 5 new migrations together on the local DB first: 1225 of 1225 pgTAP tests pass.
- Pushed them to production (`db push --linked --yes`): guide_kind, nutrition_guides, ai_hybrid, starter_nudges, sc_gym_starters.
- Merged #120, #121, #122 and #123 in that order. Each merge waited for green CI on the PR's head commit.
- Production deploy is green. `/`, `/nutrition`, `/exercises`, `/start`, `/programs` and `/legal/privacy` return 200.
- Live walkthrough signed in, then PR #126 (no migration): athlete links on public pages, a Nutrition link, "reviewed" wording instead of "a second coach checks", and Progress points to a free plan. Not tested live: starting a session (it would start a plan on the owner's account).
- Form check: 9 more movements built, hidden from athletes until calibrated (PRs #127, #128). [[decision-form-check-more]]

## Bugs and errors
- The Gemini free tier allows 20 requests a day per project, not the 200 the global cap assumed. The eval used them up, so the first live question failed with a friendly message. The owner chose free with a cap of 15 (PR #125, migration on production).
- #122 and #123 conflicted with main after the earlier merges: the Ask page (`prefill` plus the fallback limit of 5), the Today page (`recommendStarter` now returns `{ plan, coachFirst }`) and `sample_content_test.sql` (guides and the 21 S&C and Gym slugs). Fixed by hand, then checked with verify, pgTAP and regenerated types.
- Supabase commands run from `packages/db`, not the repo root, on this PC.

## Needs you
- The real eval: it needs a spare Gemini key, or a paid plan, because it shares the 20 a day with the site.
- Confirm Tele-MANAS 14416, the global cap of 200 and the AI paragraph in `/legal/privacy`.
- Decide on a "request an invite" form.

## Next
- After the owner's items: invite testers on `/admin/people`.

## Later: design review of /learn/sc (PR #129, merged and live)
- The S&C filter "Type" that held the discipline is now "Focus", so no sport repeats a filter name. A test in `content.test.ts` checks this.
- A sport with no photos of its own shows a dark tile that names the focus, not one stock photo 21 times (`lesson-picture.tsx`).
- The library grid keeps 2 columns up to 1024 px.
- Owner decides: move the 4 nutrition articles out of the S&C exercise grid, and reword the sample notice.

## Later: muscle maps and Nutrition and diet (PR #130, #131, merged and live)
- PR #130: migration `20270111000000_sc_muscles.sql` gives 17 S&C exercises their muscles, checked against ACE, Human Kinetics, Strengthlog and a 2020 deadlift EMG review. The gym barbell row is now lats first. Pushed to production with the owner's "push".
- PR #131: a muscle-map key on every tile grid. The 4 nutrition guides left the S&C grid. "Nutrition" is in the visitor header and phone menu, and the page is "Nutrition and diet". Guide pages read as articles. S&C drops the Type and Equipment filters. Beginner items lead each group. A "Start a free plan" link sits above each library.
- Below 1280 px, "For coaches" leaves the header, because the header wrapped at 1024 px even before this work.
- Lesson: a PR that needs another PR's data fails e2e until it merges main. Merge the data PR first, then update the branch.
- Kept: "Reviewed by FitSphere" on each tile (decision D1). The owner can ask to change it.

## Later: Learn catalogue and exercise links (PR #132, merged and live)
- The Learn hub was a copy of the home page: the same sport cards and "start here" tiles. It is now the catalogue: every lesson of each sport, grouped by topic, with jump links, then Exercise reference and Nutrition and diet.
- 22 reference exercises link to their full lesson through the map in `lib/exercises.ts`. Their pages say "FitSphere has a full lesson", and their list tiles say "Full lesson". One-Arm Kettlebell Swings has no steps in the dataset, so it is hidden and not linked.
- Merging needs the owner's "merge" in chat. The auto-mode classifier blocks `gh pr merge` without it, even with the merge rule.
