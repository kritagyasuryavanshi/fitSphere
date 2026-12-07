---
name: session-21
type: session
description: 2026-12-07: KRITAGYA PC finished after the restart: local DB, pgTAP, e2e, Codex and the Supabase link all work
updated: 2026-12-07
date: 2026-12-07
pc: kritagya
---

Follows [[session-20]]. Touched: [[env-kritagya-pc]], [[lesson-e2e-port]], [[lesson-lenovo-local-storage]], [[db]].

## Done
- After the restart Docker runs. `npm run db:start` applied every migration and the seed; `npm run test:db` passes (56 files, 1133 tests).
- `apps/web/.env.local` written the same way CI writes it (the three local Supabase values).
- e2e: 262 of 264 pass (22 skipped by design). The 2 failures are the styleguide test, which only passes on a production build ([[lesson-e2e-port]]).
- Codex CLI 0.174.0 installed and signed in with ChatGPT.
- Supabase CLI signed in and linked to production (`mxrwjhdqglozdxsgtjgw`). The three version pins the link writes are moved to `supabase/.temp.off` ([[lesson-lenovo-local-storage]]).
- PR #96 merged (CI green): the styleguide test skips on local dev-server runs and still runs in CI ([[lesson-e2e-port]]).
- Claude Code status line on this PC shows context use, the 5-hour and weekly plan limits and the session cost (`~/.claude/statusline.js`; not part of the repo).

## Bugs and errors
- The first e2e run used `E2E_PORT=3100`, so every sign-up email link redirected to a closed port 3000 ([[lesson-e2e-port]]).
- PowerShell refuses `npx` (`npx.ps1`: running scripts is disabled). `npx.cmd` works. The `!` prompt in Claude Code is not a TTY, so `supabase login` must run in a normal terminal.

## Next
- The owner items in `MEMORY.md`: invite testers, the domain, the lawyer, the CA.
- Optional on this PC: the Vercel CLI (`vercel login`, `vercel link`).
