# fitSphere

A sports learning, training and coaching web app: Next.js, Supabase and Vercel. Scope and stack: `PROJECT.md`. Design: `docs/designs/fitsphere-v1.md`.
This file is the one source of project rules. `AGENTS.md` adds only what differs for Codex.

## Start of a session
1. `git pull`, then `npm ci` if `package-lock.json` changed.
2. Read `MEMORY.md` (current state) and the latest session note it names.
3. Find the notes the task needs in `docs/memory/INDEX.md`, or with `grep -rl <word> docs/memory`. Read `TASKS.md` for owner items.

## End of a session
The details are in `docs/memory/memory-system.md`.
1. Write `docs/memory/session-N.md`, and update the notes for any new decision, lesson or fact.
2. Bring `MEMORY.md` (current state only, under 60 lines) and the owner items in `TASKS.md` up to date.
3. Run `python docs/plans/build_board.py`. It fails on a broken link or an orphan note.
4. Commit, push and republish the board artifact.

## Where things live
The owner works on three PCs, one at a time, so the repo path varies: `C:\Users\kritagya\fitSphere`, `C:\Users\LENOVO\Desktop\Projects\fitSphere` and `C:\Users\WELCOME\fitSphere`.
Keep every project file in this repo, project memory included. Do not leave it only in Claude's auto-memory or on one PC.
Plans are in `docs/plans/`; its `board.json` is the task list. Commands that run without a prompt are in `.claude/settings.json`.

## Checks
- Run `npm run verify` (typecheck, lint, tests, build) before you call a task done. Tasks on the board carry their own acceptance criteria.
- For database changes, with Docker running: `npm run db:start`, `npm run db:reset`, `npm run test:db`, then `npm run db:types`.

## Approval
Allowed without asking: commits, pushing a branch, opening a PR and read-only production queries.

Ask the owner first, every time:
- **Merging a PR, or any push to `main`, docs included.** Every push to `main` deploys production. First have green CI on the PR's head commit and its reviews done: Codex and `/code-review`, plus `/security-review` for sign-in, access or payment changes. Then wait for the owner's "merge", and check the live site after it.
- **Production migrations** (`supabase db push --remote`) and any other production write. Before you ask, have green CI on the head commit and a clean `--dry-run`. When the owner says yes, push the migration before you merge its PR.
- **Secrets and environment variables**, in Vercel, Supabase or GitHub.
- **Spending, new accounts, and deleting data.**

Never force-push. Never put secrets in the repo.
These limits replace the 2026-11-19 notes `decision-merge-deploys` and `decision-autonomy`, which allowed merges and migrations without asking.

## Paired review with Codex
Only when the owner asks for a joint review, and only if `AI-COLLAB/README.md` exists on this PC. The folder is not committed yet, so other PCs do not have it. If it is missing, say so and review without it.
Read that README. Use the coordinator once per scoped brief. Review both replies and record unresolved decisions. Never launch another coordinator from a worker. No automatic implementation, publishing or changes to app data. Existing repository memory remains authoritative.
