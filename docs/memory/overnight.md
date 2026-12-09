---
name: overnight
type: decision
description: 2026-12-09: the owner's morning list after the overnight run: migrations to push, PRs to merge, env vars and confirmations
updated: 2026-12-09
---

# Overnight 2026-12-09: items for the owner

## Done
- 2026-12-09, owner said yes: all 5 migrations pushed to production; #120, #121, #122, #123 and #124 merged. Items 1, 2, 6 and 7 are done.
- #119 (M3: `/start`, Today plan offer, "Only you see this") merged; Vercel deploys main.

## Needs the owner's yes
1. **PR #120 (M4 nutrition)** has migrations `20270106000000_guide_kind.sql` and `20270106000100_nutrition_guides.sql`. CI green is required, then: say yes to `db push --remote`, then merge #120 (order matters: push first).
2. **PR #121 (M5 hybrid AI)**, stacked on #120, has migration `20270107000000_ai_hybrid.sql` (new kinds, 5 a day, global cap 200). After #120: push, then merge.
3. **Gemini in production (D1)** needs env vars on Vercel: `AI_PROVIDER=gemini` and `GEMINI_API_KEY` (rotate the old key first). A secret change: only the owner does it.
4. **Run the real eval** once a key is on a PC: `cd apps/web && AI_PROVIDER=gemini npm run eval:ai`. No Gemini key is on the overnight PC, so only the fake-model eval ran.
5. **Confirm** Tele-MANAS 14416 (D8), the global cap of 200 against the Gemini quota, and the new privacy-policy paragraph on AI (`/legal/privacy`).
6. **PR #122 (M6 appeal items)** has migration `20270108000000_starter_nudges.sql`. Push the migrations in timestamp order (#120, #121, #122 together is simplest), then merge in the same order. Also decide on a real "request an invite" form (it would collect emails).
7. **PR #123 (M7 S&C and Gym plans)** has migration `20270109000000_sc_gym_starters.sql` (21 cards published, 2 plans). Push after #122's migration, then merge.

## No migration: merge when CI is green
- #124: library tiles say "Reviewed by FitSphere" for FitSphere cards, not "Coach-verified". No migration.
