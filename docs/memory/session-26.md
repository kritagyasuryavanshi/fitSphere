---
name: session-26
type: session
description: 2026-12-09 overnight: new-user path M4 to M7 built, four PRs wait for the production push
updated: 2026-12-09
date: 2026-12-09
pc: kritagya
---

Follows [[session-25]]. Touched: [[decision-new-user-path]], [[decision-overnight-run]], [[decision-movement-cards]], [[overnight]].

## Done
- M4 nutrition: PR #120 (4 guides, `/nutrition`, protein and water tools). Has migrations.
- M5 hybrid AI: PR #121, stacked on #120 (general answers, eating-disorder referral, 5 a day, a global cap of 200, Gemini anywhere a key is set). Codex reviewed it. Has a migration.
- M6 appeal items: PR #122 (weekly ring, starter reminders, session summary, lesson chips, the hero form-check link). Codex review: one email per athlete and one run at a time, both fixed with a test. Has a migration.
- M7: PR #123, the S&C Athletic Base and Gym Foundations plans with 21 cards (`docs/plans/starter-sc-gym-content.md`, `docs/plans/starter-sc-gym-plans.json`). `recommendStarter` now gives home lifters the S&C plan and shows "Find a coach" first to experienced athletes. Has a migration.
- PR #124 (open, CI running at session end): library tiles said "Coach-verified" for FitSphere cards. They now say "Reviewed by FitSphere", as the lesson page does. No migration.

## Bugs and errors
- A new kind of item (guides) broke old tests that assumed every non-sample is a coach lesson. When you add a kind or a starter plan, grep the tests for `is_sample`, `kind = 'starter'` and "Coach-verified".
- In a Python heredoc, `\b` became a backspace and `'\n'` a real newline. Use the Edit tool for regexes and escapes.
- The local e2e run is flaky under full load on this PC. Specs pass when run alone.
- The M7 migration generator lives in the scratchpad (`gen3.py`, `tpl3.sql`). If it is lost, edit the migration JSON directly.

## Needs you
See [[overnight]]: push the four migrations to production in timestamp order (#120, #121, #122, #123), then merge in the same order. Gemini env vars, the real eval, and three confirmations are listed there too.
