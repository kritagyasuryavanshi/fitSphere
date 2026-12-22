---
name: session-34
type: session
description: 2026-12-22: next-load cap (#178), 3D body (#179), and new rules and memory for Opus 5.6
updated: 2026-12-23
date: 2026-12-22
pc: kritagya
---

# Session 34 (2026-12-22)

Follows [[session-33]]. Touched: [[memory-system]], [[tooling]], [[owner-decisions]], [[state-log-2026]], [[decision-merge-deploys]], [[decision-autonomy]], [[decision-body-3d]].

## Done
- #178: the set logger never suggests more than the 500 kg a log takes.
- #179: a 3D body at `/exercises/body` that people turn and tap: about 200 named muscles in three layers. With exercises per part, a banner on `/exercises` and a section on the home page.
- 2026-12-22: #178, #179 and #180 merged after the owner's "merge when green"; the live page was checked at desktop and phone size.
- 2026-12-23: Codex reviewed the last fixes of #179 and then the follow-up PR: wrong exercise steps, heavy lower back picks, links, layers and cards that disagreed with the exercise page. Fixed on `fix/body-3d-review`.
- The owner asked for new rules and memory in place of those written for older models. `CLAUDE.md`, `AGENTS.md` and `MEMORY.md` are rewritten and shorter. The old `MEMORY.md` is kept word for word in [[state-log-2026]].

## Bugs and errors
- Codex's sign-in was revoked early on; the owner signed in again and it reviewed #178, #179 and #180. Its findings are fixed in each PR.
- The phone run of the exercise filter e2e test is flaky on the local dev server: it can pick a filter before the page script is ready.

## Needs you
- Say "merge" for the follow-up PR `fix/body-3d-review`.
- Try the 3D body on a real phone, and have a coach check the picks.
- Decide: should a coach's fixed load beat the automatic +2.5 kg suggestion?
