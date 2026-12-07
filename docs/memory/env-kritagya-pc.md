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
- Not on this PC yet: Codex CLI, Bun, the Vercel CLI and a Supabase CLI login. `gh` needs `gh auth login` (with the `workflow` scope) before pushing ([[lesson-gh-workflow-scope]]).
- `apps/web/.env.local` is made from `npx supabase status` once Docker runs ([[db]]).

Hub: [[project-overview]]. Working across PCs: [[multi-pc-workflow]].
