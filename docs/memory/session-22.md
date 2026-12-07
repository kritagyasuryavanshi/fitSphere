---
name: session-22
type: session
description: 2026-12-07 and 12-08: app ideas, the AI video kit, the how-to-perform lesson page (PR #97), the KRITAGYA PC tooling and the first live design review
updated: 2026-12-08
date: 2026-12-08
pc: kritagya
---

Follows [[session-21]]. Touched: [[env-kritagya-pc]], [[tooling]], [[db]].

## Done
- 2026-12-07: the owner asked why the app looks basic. Ideas agreed: a full exercise library, an AI form check, a progress analyser, AI demo videos. The video kit is `docs/plans/ai-exercise-videos.md`. The owner chose YouTube clips as motion references against advice.
- PR #97 merged (CI green), migration `20270101000000_lesson_demo` pushed to production first. Lessons get a clip window (a muted loop of just the movement), up to 4 key positions, up to 6 do/don't pairs and a front/back muscle map. All optional in the coach editor. Production has 34 sample items and 0 videos.
- Tooling on this PC: full permissions, frontend-design, ponytail, hallmark, gstack core and design packs, the shared rulebook, the Codex plugin and `~/.codex/config.toml` (`gpt-6-luna`). See [[env-kritagya-pc]].
- First live design review (gstack `/design-review`, report only): design C+, AI slop C. Report in `~/.gstack/projects/kritagyasuryavanshi-fitSphere/designs/design-audit-20261208/`.

## Design review findings, worst first
1. Library tiles are identical black boxes; every card says "Sample, awaiting a coach".
2. No page shows the app itself (Today, the timer, the coach view).
3. Template outline cards and three 3-up text rows.
4. /coaches has 9 filters for 1 demo coach; /programs has 1 demo program.
5. Dead space on /learn, /coaches and the footer.
6. The home hero carousel competes with the headline.
7. Type jumps from 115-130 px titles to 14 px meta.
8. The phone home page is about 5,900 px long.
9. Little motion.

## Bugs and errors
- Local full e2e on the dev server times out on first compiles; the same specs pass on a rerun, and CI passed in full.
- Python on Windows writes CRLF in text mode; write with `newline=''`.

## Next
- The owner chooses: quick wins first (tile pictures, one Sample note per page, hide coach filters under 5 coaches, a static hero), or the home and for-coaches redesign.
- Restart Claude Code, then `/codex:setup`.
