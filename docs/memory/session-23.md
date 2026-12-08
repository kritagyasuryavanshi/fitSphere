---
name: session-23
type: session
description: 2026-12-08: home and /for-coaches redesign with real app screenshots
updated: 2026-12-08
date: 2026-12-08
pc: kritagya
---

Follows [[session-22]]. Touched: [[decision-redesign-home]], [[design-system]], [[env-kritagya-pc]].

## Done
- The owner picked the redesign. Plan artifact: https://claude.ai/artifact/NtdCTfFHJ5ki9Cpa8hUtps
- Home: a static hero, a band of 3 real app screens, colour-field sport tiles with large counts, one "Start with the basics" row with picture tiles, the S&C band, a volt coach band, a full-width footer.
- /for-coaches: three rows, each with a real coach screen (builder, invite, roster), a dark "How lessons go live" band, a volt apply band.
- Library tiles show the muscle map or a sport photo instead of a black box.
- Phone home height: about 4,400 px in production (was 5,943); the 3,500 px goal was not met without cutting content.
- `npm run verify` passes; the smoke, links, a11y, coach-applications, library and lesson e2e specs pass (60).

- Codex review (owner asked, gpt-6-luna, diff piped on stdin because the Windows sandbox blocks its git): 2 medium findings. Muscle ids vs map keys: rejected, the ids are slugs that match. The shots script had no local-only guard: fixed.

- PR #99 merged (owner: "merge and put it live after testing"): one sample note per library page; boxing photos without the near-black one, no contrast filter, varied crops; tighter phone padding. The owner said a newcomer must learn everything from home, so no section was cut and the 3,500 px goal was dropped. Live check passed at 1440 and 390: phone home 4,149 px, no page errors.
- The live check showed the home gym tiles as chest, chest, back, back (one per main muscle). PR #100 picks one per body part (`onePerGroup` in `lib/variety.ts`).
- PR #101, other pages (owner picked "finish other pages"): /coaches hides its 9 filters below 5 live coaches (they still show when a link sets one) and adds a volt "Founding coaches wanted" card; /programs gets ink program cards, the joining steps beside the real Today screen, and a volt coach band; /learn gets a "Start here" row with the first lesson of each sport. The find-coach e2e now makes 5 coaches so its filters show.

- The owner said the muscle diagram looked bad. It now uses real anatomy art (see [[decision-redesign-home]]), shipped once as a cached SVG sprite, about 20 KB compressed.

- PR #102 merged and tested live: real anatomy muscle map, main muscle in bright red (the owner found black unclear). A realistic 3D render is parked in TASKS.md.
- CI `db`/`e2e` failed twice on `supabase start` (registry rate limit, port 54322 in use); a rerun passed both times. A retry step would fix it if it keeps happening.

## Bugs and errors
- A dev server started by hand lacks `E2E_AUTH_CONFIRM`, and Playwright reuses it, so sign-in specs fail. Let Playwright start the server.
- `codex exec` and `codex review` cannot run `git` here (read-only sandbox blocks CreateProcess). Pipe the diff in with `codex exec -s read-only -`.
- A swipe row without links fails axe `scrollable-region-focusable`; give it `tabIndex={0}` and a label.

## Next
- PR #98 merged on green CI (owner: "merge it when green").
- Design review on production after the merge: design C+ -> B+, AI slop C -> B+. Report: `~/.gstack/projects/kritagyasuryavanshi-fitSphere/designs/design-audit-20261208/design-audit-after-pr98.md`.
- Open, all medium: boxing tile photos repeat and look near black; "Sample" on every library tile; the 4 home gym tiles are all chest; phone home 4,293 px (goal 3,500).
