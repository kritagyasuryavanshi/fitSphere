---
name: session-29
type: session
description: 2026-12-14: phone tab bar fix checked in WebKit, Akash's home page feedback fixed, home page rebuilt for new visitors, first SEO base
updated: 2026-12-14
date: 2026-12-14
pc: kritagya
---

Follows [[session-28]]. Touched: [[bug-phone-tab-bar]], [[feedback-akash-home]], [[decision-home-finder]].

## Done
- Phone tab bar (#144) merged and live. WebKit check on this PC: every tab opens its page.
- #147, merged and live, holds the rest (it replaced #145 and #146): tab labels at 320 px, the phone mockups and lesson tiles, the new home page, site search and the SEO base.
- Installed for this PC: the `find-skills` skill and the Context7 MCP server.

## Bugs and errors
- The home page showed placeholder (sample) lessons. It now shows reviewed ones only.
- Search called FitSphere's own lessons "Coach-verified", against decision D1. Fixed.

## Needs you
- Try the live tab bar in Safari on an iPhone.
- Buy a domain before any SEO push, then add it to Google Search Console.
- Decide when sign-up opens beyond invites: until then a new visitor cannot start a plan.

## Next
- Form check Phase 2: the owner films 10 clips per movement.

Later the same day: coach platform research, see [[decision-coach-all-sports]], and the owner dashboard, see [[decision-owner-dashboard]].

## Coach link sign-up and copy tools
Live (#149), migration first. See [[decision-coach-link-signup]].

## Strength coach tools, first step (2026-12-15)
The owner approved them. See [[decision-percent-loads]].

Seen on the way, not fixed: the server logs `Date.now()` while prerendering for `/join/[code]`. It is in CI since before #149, and the page works.

## Add greyed out in the builder (2026-12-15)
The owner could not add a drill on an iPhone. A week without a session disabled every Add, and the reason was off screen. Changing weeks did the same. Now Add uses the week's session, or starts one on day 1, and says so in a pop-up. Live (#151). Test: `apps/web/e2e/add-drill.spec.ts`. See [[programs]].

## Coach videos (2026-12-15)
The owner said adding a lesson was too complicated and approved free uploads. They were built, then taken out the same day: the owner has no card for storage and chose YouTube only. #153 keeps the short video form and videos for own athletes. See [[decision-coach-videos]].

## Coach videos live, and a full app review (2026-12-15)
Codex review of #153 found that a coach could bring back a video an admin removed. Fixed with a test first, reviewed again by Codex, then the migration went to production and #153 merged. See [[decision-coach-videos]].

The owner asked for an end-to-end review. Claude and Codex reviewed apart, then checked each other. No critical issues. Report: https://claude.ai/artifact/D4Xa95tX8ir3N1zuGk5Y8q.

Confirmed and open, most urgent first:
- A suspended coach keeps reading free-program athletes' logs and body data (`coach_can_read`, `coach_reads_program`, `coach_reads_body` ignore suspension).
- With the network off, logging a set shows the error page in place of the player (reproduced in Playwright).
- The profile-visibility toggle remounts the builder and drops unsaved edits; two tabs can overwrite a draft.
- `export_my_data` misses `bookings`, `coach_debts` and `reports`.
- Smaller: the email job reports healthy when sends fail, 50 emails per run, the 1,000-row cap on progress and coach dashboard, Sentry adds 128 KB gzip to every page.

## UI review fixes, lesson photos (2026-12-15 to 2026-12-16)
- Suspended-coach fix: migration on production, #154 merged. A suspended coach no longer reads free-program athletes' logs or body data.
- Codex on gpt-6.3-astra reviewed 62 screenshots. Report: https://claude.ai/artifact/At7GSvXfqy6283HRR5uWAb. The owner said "fix everything". Four PRs, all merged: #155 numbers that misled, #156 public pages, #157 athlete screens, #158 coach screens.
- Lesson photos: open sources (Commons, Openverse) had almost nothing that shows a movement. Pexels had 8. Each photo was checked by eye for the right hand and shape, since a wrong one teaches the wrong technique. The map is `lessonPhotos` in `apps/web/src/components/lesson-picture.tsx`; an owner photo needs one line there and no credit.
- Lesson: the local dev server times out under e2e load after hours of running. Run e2e against a production build (`npm run build`, then `CI=1`).

## New free starter plans (2026-12-16)
- The owner asked for real programs behind the free plans. Codex researched with web search (reports in `docs/plans/research/`, with #159). Plan page: https://claude.ai/artifact/DHkLgzZ2vkRvCQmRvj4huG. The owner approved it and asked for no credits.
- Three stacked PRs: #159 S&C (gym and home), #160 Gym, #161 Boxing. Each is a content migration built by `docs/plans/starter-v2/build.py`, with pgTAP tests and a Codex review.
- Lesson: the app suggests more weight once every set reaches the prescribed reps, so a plan prescribes the top of a rep range (Codex P1 on #160).
- Lesson: retiring a plan must wait until its replacement is ready, or new athletes get no plan (Codex P1 on #159). `retire_starters` fails the migration instead.
- Lesson: e2e tests that use "a sample lesson" break when a sample becomes real. Pick one that stays a sample, such as `cable-fly` or `med-ball-rotational-throw`.
- Known limit: the home plan adds reps each week, but the app still suggests +2.5 kg once a week's reps are hit. Fine with a fixed dumbbell; an auto-progress rule per plan is a separate idea.
- 2026-12-16: the owner said go. Migrations pushed (dry run, push, up to date), checked in production (4 new plans ready, 3 old retired), then #159, #160, #161 squash-merged in order. Stacked PRs after a squash merge: retarget to main, merge main in, keep the branch side of each conflict after checking main matches the parent branch.

## Review fixes (2026-12-16, after the plans went live)
- #162: a server action call rejects with a `TypeError` when the network is down. `orOffline` in the player turns that into a form error, so the set stays to retry. No offline queue.
- #163: the builder was keyed on `programs.updated_at`, which the profile switch also moves. Now keyed on the draft (id, title, summary, weeks, session ids). A draft save rewrites session ids.
- #164: `export_my_data` adds `bookings`, `coach_debts`, `reports_filed`. Reports about a person stay out. Codex: no P1.
- #165: `sendFailures` makes failed sends a job failure for the health alert.
- Lesson: run `npm run db:reset` before `npm run test:db` after e2e runs, or seeded tests fail on leftover rows.
- 2026-12-16: the owner said yes. Migration `20270120000000` pushed (dry run, push, up to date, function checked), then #164, #162, #163, #165 merged.

## Last review fixes (2026-12-17)
- #166: `bundleSizeOptimizations` in `withSentryConfig` works under Turbopack (measured; the `webpack.treeshake` options do not).
- #167: `drainOutbox` claims until a short batch or a 200 s deadline. `claim_emails` locks a claimed row for 10 minutes.
- #168: `lib/all-rows.ts` pages an ordered query past `max_rows = 1000`.
- #169: builder optimistic lock, `lib/program-stamp.ts`. The builder is keyed on its own save (`?saved=<time>`) and keeps the stamp it loaded. Codex two rounds. Shortcut kept: two saves in the same split second; the fix would be the check inside `save_program_draft`.
- #170: the +2.5 kg hint adds "No heavier weight? Do 2 more reps". The rule already keeps the weight when a plan raises the reps.
- 2026-12-17: the owner said yes; #166 to #170 merged.
