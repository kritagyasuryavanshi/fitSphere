# fitSphere

A sports learning, training and coaching web app: Next.js, Supabase and Vercel. Scope and stack: `PROJECT.md`. Design: `docs/designs/fitsphere-v1.md`.
This file is the one source of project rules. `AGENTS.md` adds only what differs for Codex.

## Coding with Codex

Read the ten stages in ~/.claude/CLAUDE.md first. Use this FitSphere workflow in both tools. Do only the assigned stage and return the result. Codex leads, Claude builds, Codex verifies.

1. Research. Codex checks user needs, competitors, project evidence and technical options. Label assumptions.
2. Brainstorm. Claude and Codex independently propose solutions to the same sanitized brief, exchange critiques, and record agreement and unresolved questions.
3. Plan. Codex proposes one design, scope, tradeoffs, cost and measurable tests with expected results before coding.
4. Plan approval. Wait for explicit owner approval of design, features and scope. Ask again if scope changes.
5. Build. Only Claude writes application code. Claude implements approved changes, runs local checks and sends Codex the diff, evidence and risks.
6. Verify. Codex independently inspects the diff and tests functionality, performance, accessibility, privacy and edge cases. Cite file and line, reproduction, expected and actual results for each defect. Include final diff review for high-risk changes.
7. Correct. Claude verifies the findings and fixes confirmed issues.
8. Retest. Codex repeats the failing cases and regressions. Repeat stages 7 and 8 as needed. Report passed, failed, blocked and skipped tests separately.
9. Release approval. Obtain explicit owner approval for each merge and production deployment after the required checks below. Plan approval covers development only. Retain all other approval gates.
10. Post-deployment. Codex checks the live release safely against the agreed criteria and reports evidence and remaining risks.

Use direct handoffs when Codex leads. Claude returns its results without launching another Codex job. When Claude coordinates, use the Codex plugin or a read-only Codex CLI review. If a tool is unavailable, report the blocked stage. Continue only authorized local checks. A self-review never counts as independent verification. Keep private material and credentials out of handoffs.

## Start of a session
For implementation sessions on a clean branch only. Review and planning sessions stay read-only except for requested documents.
1. `git pull`, then `npm ci` if `package-lock.json` changed.
2. Read `MEMORY.md` (current state) and the latest session note it names.
3. Find the notes the task needs in `docs/memory/INDEX.md`, or with `grep -rl <word> docs/memory`. Read `TASKS.md` for owner items.

## End of a session
For approved implementation work only. Ask before posting or publishing anything. The details are in `docs/memory/memory-system.md`.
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
Local commits and read-only production queries are allowed. Ask before external posting, including publishing branches or opening PRs.

Ask the owner first, every time:
- **Merging a PR, or any push to `main`, docs included.** Every push to `main` deploys production. First have green CI on the PR's head commit and its reviews done: Codex and `/code-review`, plus `/security-review` for sign-in, access or payment changes. Then wait for the owner's "merge", and check the live site after it.
- **Production migrations** (`supabase db push --remote`) and any other production write. Before you ask, have green CI on the head commit and a clean `--dry-run`. When the owner says yes, push the migration before you merge its PR.
- **Secrets and environment variables**, in Vercel, Supabase or GitHub.
- **Spending, new accounts, deleting data, irreversible actions, and posting anywhere.**

Never force-push. Never put secrets in the repo.
These limits replace the 2026-11-19 notes `decision-merge-deploys` and `decision-autonomy`, which allowed merges and migrations without asking.
