---
name: session-25
type: session
description: 2026-12-09: form check fixes, nav, boxing movement cards M0 to M2
updated: 2026-12-09
date: 2026-12-09
pc: kritagya
---

Follows [[session-24]]. Touched: [[decision-movement-cards]], [[decision-reference-exercises]], [[decision-new-user-path]].

## Done
- PRs #107 to #111 merged: the form check reads real phone videos, shows a rep-by-rep report with tips, and checks tempo and consistency. The redesign came from a design review.
- PR #110 merged: Exercises and Form check have their own place in the header, menu and footer, not under Learn.
- PR #112 merged: the boxing movement cards spec, `docs/plans/boxing-cards.md`.
- M0: the owner approved the 5 card texts (stance, guard, jab, cross, slip).
- PR #113 merged (M1): notes and faults tables, the seed, and coaching text for the AI guide. Codex found no RLS or grant issue.
- PR #115 merged (M2): the cards show on the lesson and review pages.
- The cards migration is on production (owner's yes). All 5 cards are in review there. The owner got the reviewer role on production (owner's choice), because an admin cannot change their own roles in the app.
- The owner set a new direction for people with no coach: [[decision-new-user-path]].

## Bugs and errors
- A tall phone video skewed every angle: MediaPipe x is a share of the width and y a share of the height. Scale x by width ÷ height first (PR #111).
- After M1 the 5 lessons are in review, so 8 pgTAP files and many e2e tests that used the jab broke. Each pgTAP file now publishes them at its start; e2e has a global setup.
- Merging a stacked PR's base with `--delete-branch` closes the stacked PR. Reopen it against main (#114 became #115), or retarget before the merge.
- `codex exec` here rejects its own shell commands (approval policy), and `gpt-6-astra` is not available on this ChatGPT account. Pipe the diff on stdin with `-c approval_policy="never"`; the default model is `gpt-6-luna`.

## Needs you
- Approve the 5 cards on `/review` now. Until then the lessons are hidden, also inside the 4 program sessions that use them.
- Film the calibration clips for M3 (3 good and 3 faulty per check).

## Next
- The spec for the new-user path: starter plans, nutrition, and the "ask for help" AI.
- M3: hold mode for stance and guard, after the clips.

## Later the same session (new-user path)
- PR #116 merged: the review queue lists cards with no author.
- PR #117 merged (new-user path M1): starter plans, `programs.kind = 'starter'`, `start_starter`, `starter_plans()`. Codex found no data leak.
- M2 is on branch `starter-plans-m2`, not pushed yet: migration `20270105000000_boxing_basics.sql` publishes the 5 cards, adds 9 more cards and seeds the Boxing Basics plan. Text: `docs/plans/boxing-basics-content.md`, plan: `docs/plans/boxing-basics-plan.json`. DB suite passes (1197). The generator script lived in the scratchpad: edit the migration JSON directly if it is lost.
- **The owner said yes to `db push --remote` for M1 and M2.** Push after the M2 e2e run passes, then open the M2 PR, then start M3 (`/start`, the Today recommendation, "Start your first session" at the end of sign-up).
- #118 (M2) CI failed once on `lesson.spec.ts` (the phone test used `lead-hook`, now a real card); fixed to `heavy-bag-rhythm`. A background job merges #118 and then runs `db push --remote` (owner said yes) when CI is green. If this session ended first: check #118, then push if `npx supabase migration list --linked` shows 20270104/20270105 missing remotely.
- M3 is PR #119 on `starter-plans-m3` (built on M2): `/start`, `/start/[slug]`, Today plan offer (`lib/starter.ts`), "Only you see this" on starter plans, hero and header link to `/start`. Merge after #118 when the owner says so. Left for later: step-up card (M6), "Find a coach first" rule (M7).
