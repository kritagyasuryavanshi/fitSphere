---
name: session-27
type: session
description: 2026-12-09: the owner said yes; 5 migrations pushed to production and PRs #120 to #123 merged
updated: 2026-12-09
date: 2026-12-09
pc: kritagya
---

Follows [[session-26]]. Touched: [[overnight]], [[decision-new-user-path]].

## Done
- Tested all 5 new migrations together on the local DB first: 1225 of 1225 pgTAP tests pass.
- Pushed them to production (`db push --linked --yes`): guide_kind, nutrition_guides, ai_hybrid, starter_nudges, sc_gym_starters.
- Merged #120, #121, #122 and #123 in that order. Each merge waited for green CI on the PR's head commit.
- Production deploy is green. `/`, `/nutrition`, `/exercises`, `/start`, `/programs` and `/legal/privacy` return 200.

## Bugs and errors
- #122 and #123 conflicted with main after the earlier merges: the Ask page (`prefill` plus the fallback limit of 5), the Today page (`recommendStarter` now returns `{ plan, coachFirst }`) and `sample_content_test.sql` (guides and the 21 S&C and Gym slugs). Fixed by hand, then checked with verify, pgTAP and regenerated types.
- Supabase commands run from `packages/db`, not the repo root, on this PC.

## Needs you
- Rotate the Gemini key, then set `AI_PROVIDER=gemini` and `GEMINI_API_KEY` on Vercel.
- Run the real eval: `cd apps/web && AI_PROVIDER=gemini npm run eval:ai`.
- Confirm Tele-MANAS 14416, the global cap of 200 and the AI paragraph in `/legal/privacy`.
- Decide on a "request an invite" form.

## Next
- After the owner's items: invite testers on `/admin/people`.
