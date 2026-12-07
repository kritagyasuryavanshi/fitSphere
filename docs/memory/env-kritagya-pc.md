---
name: env-kritagya-pc
type: environment
description: KRITAGYA PC (LAPTOP-K24VB6M4), the third PC, set up 2026-12-07: Node 22, gh, Python 3.13, Docker Desktop 4.101
updated: 2026-12-07
---

- Repo: `C:\Users\kritagya\fitSphere`, cloned from GitHub on 2026-12-07 ([[session-20]]).
- Windows 11 Home, 16 GB RAM, about 324 GB free on C:. Firmware virtualization is on (a hypervisor runs for VBS).
- Installed with winget on 2026-12-07: Node 22.23.5 (npm 10.9), GitHub CLI 2.106, Python 3.13 (user scope; `python` works, not the Store stub), Docker Desktop 4.101 (WSL 2 backend, license accepted, the user is in `docker-users`). WSL was installed with `wsl --install --no-distribution`, and a restart was needed before WSL 2 and Docker could start.
- Git author set globally to the owner ([[decision-git-author]]).
- `npm ci` and `npm run verify` pass (13 of 13 tasks). Playwright Chromium is installed.
- After the restart ([[session-21]]): Docker runs; `db:start`, `test:db` (1133 tests) and e2e (262 of 264; see [[lesson-e2e-port]]) pass. `apps/web/.env.local` holds the three local Supabase values ([[db]]). Port 3000 is free here, so run e2e without `E2E_PORT`, with `--workers=2`.
- Codex CLI 0.174.0, signed in with ChatGPT. Supabase CLI signed in and linked to production; the link's version pins sit in `supabase/.temp.off` ([[lesson-lenovo-local-storage]]). `gh` is signed in with the `workflow` scope ([[lesson-gh-workflow-scope]]).
- PowerShell blocks `npx`/`npm` scripts (execution policy); use `npx.cmd` there, or Git Bash. Run `supabase login` in a normal terminal, not the `!` prompt (not a TTY).
- Not on this PC: Bun and the Vercel CLI.

Hub: [[project-overview]]. Working across PCs: [[multi-pc-workflow]].

## Claude tooling (2026-12-08)
- Plugins: frontend-design (official, on), ponytail (task names not sent, no webhook), hallmark.
- Bun 1.4.5 by winget (not on the Git Bash PATH; it lives under `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Oven-sh.Bun_*`). gstack 1.109 in `~/.claude/skills/gstack`, packs core and design. Its setup added hooks: a destructive-command guard and skill contracts.
- `~/suryavanshi-claude` is cloned. Its skills and agents are copied (no symlinks, no `sync.sh` hook). `~/.claude/CLAUDE.md` imports its rulebook, with two overrides: Chrome tools allowed, and WebSearch in place of firecrawl.
- Full permissions in `~/.claude/settings.json` (owner, 2026-12-08); destructive commands stay denied. See [[tooling]].
