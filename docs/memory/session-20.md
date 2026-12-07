---
name: session-20
type: session
description: 2026-12-07: third PC (KRITAGYA) set up from scratch; verify passes; Docker waits for a restart
updated: 2026-12-07
date: 2026-12-07
pc: kritagya
---

Follows [[session-19]]. Touched: [[env-kritagya-pc]], [[multi-pc-workflow]].

## Done
- New PC with only git on it. Installed with winget: Node 22, GitHub CLI, Python 3.13, WSL, and Docker Desktop with the recommended WSL 2 backend ([[env-kritagya-pc]]).
- Cloned the repo at `514fc88`. `npm ci` and `npm run verify` pass. Playwright Chromium installed.
- `gh auth login` with the `workflow` scope; the git credential helper is scoped to `github.com/kritagyasuryavanshi` ([[lesson-gh-workflow-scope]]).
- `build_board.py` accepts `kritagya` as a session PC.

## Bugs and errors
- The `!` shell in the running Claude session did not see `gh` after its install (old PATH). The full path `"/c/Program Files/GitHub CLI/gh.exe"` worked.
- PowerShell 5.1 drops an empty-string argument, so `git config --add ... ""` failed; Bash worked.

## Needs you
- Restart the PC so WSL 2 can start, then open Docker Desktop once.
- Sign Codex in once after it is installed (`codex login`).

## Next
- After the restart: `npm run db:start`, `npm run test:db`, write `apps/web/.env.local` from `npx supabase status`, and install the Codex CLI.
- Then the owner items in `MEMORY.md`: invite testers, the domain, the lawyer, the CA.
