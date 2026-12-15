---
name: decision-starter-plans-v2
type: decision
description: 2026-12-16: new free starter plans for S&C (gym and home), Gym and Boxing, built from researched programs; no source credits
updated: 2026-12-16
---

# Starter plans, second version

The owner found the free plans weak, the S&C one most of all. Codex researched real programs with web search; Claude checked the reports. Reports: `docs/plans/research/starter-*-research.md`. Plan page: https://claude.ai/artifact/DHkLgzZ2vkRvCQmRvj4huG. The owner approved it on 2026-12-16.

- **Plans:** S&C Build Your Base (gym, 8 weeks, barbell 3x5 linear progression) and Build Your Base: Home (8 weeks, one dumbbell or kettlebell, add reps then difficulty). Gym Foundations (8 weeks, 8 to 12 reps, 2 to 3 reps in reserve, double progression). Boxing Foundations (6 weeks, rounds of 60 s, then 90 s, then 2 min).
- **Replace for new users:** the new plans are new programs. The old plans (`sc-athletic-base`, `gym-foundations`, `boxing-basics`) get `retired_at`, so they leave the start page and cannot be started. People already in one keep it.
- **No credits:** the owner sells the plans as FitSphere's own. Plan text names no coach. The wording and structure are original; only general training rules come from the research. Photo credits that a licence requires stay (Flickr CC BY on lessons).
- **Order:** S&C, then Gym, then Boxing, one PR each. Each PR: content migration, pgTAP test, Codex review of content and migration, owner yes for production.
- **Progression lives in text:** each item's `cue` (200 characters at most) says when to add weight or reps. The app does not auto-progress.
- **S&C pick:** with no gym question for S&C, the Home plan is the default. A user with Gym access in step 2, or "Full gym" for Gym, gets the gym version.
