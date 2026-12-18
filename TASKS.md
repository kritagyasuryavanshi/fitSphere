# fitSphere: Tasks

Build tasks live on the board: `docs/plans/board.json` (rendered at https://claude.ai/artifact/BPCG8ghatzZkV7v1haJ1z1). This file keeps owner-level items only.

## Now
- [ ] Owner: try one squat video on /form-check on your phone and check the new tracking stills (#173).
- [ ] Owner: run `vercel login` once on this PC (CLI and plugin installed 2026-12-18).
- [ ] Owner, later (launch is free): payments. Register a sole proprietorship, ask Cashfree in writing for Easy Split, and book a CA for GST, TCS and TDS. Razorpay Route needs more than ₹40 lakh turnover. See docs/memory/marketplace.md.
- [ ] Owner: photos for 6 boxing lessons: Cross, Lead Hook, 1-2, Parry, Slip, Pivot. Landscape, whole body, plain background. Claude adds each in one line (`lessonPhotos` in `apps/web/src/components/lesson-picture.tsx`).
- [ ] Owner: ask the lawyer about coach videos that go out without a review.
- [ ] Owner: try "Count live with the camera" on /form-check on your phone (iPhone Safari and Android). It is live (#152, merged 2026-12-19).
- [ ] Owner: finish `docs/memory/overnight.md` (migrations and merges are done): Gemini env vars; the real eval; confirm 14416, the cap of 200 and the privacy text; the invite form.
- [ ] Owner: push the `suryavanshi-claude` rulebook commit that brings Codex back (the push from LENOVO gets 403).
- [ ] Owner: push the rulebook, and switch off unused plugins. The tooling audit lists the steps: https://claude.ai/artifact/NAWsRxJUah4godqxBrXA6T.
- [ ] Optional, owner: swap your own gym and coaching photos in for `apps/web/public/images/gym-curls.webp` and `coach-pads.webp`, then drop the footer credit line.
- [ ] Owner: look at the new Today and coach dashboard on your phone.
- [ ] Owner: after form check Phase 1, film 10 clips per movement (6 for calibration, 4 held out) and save each with "Save test clip" (roadmap Phase 2). Keep any clips already filmed: they can be run again.
- [ ] Owner, when Ask AI returns: a paid Gemini or Claude key, then set `ASK_AI_VISIBLE` to true ([[decision-ask-ai-hidden]] in docs/memory). Hidden since 2026-12-18.
- [ ] Owner: try the new form check design on your phone.
- [ ] Owner: invite the first 3 to 5 testers on `/admin/people` and send them the site link.
- [ ] Owner: buy a domain, then Resend replaces Gmail so emails reach the inbox. Do it before any SEO push: set `NEXT_PUBLIC_SITE_URL`, then add the site to Google Search Console.
- [ ] Owner: decide when sign-up opens beyond invites. Until then a visitor from Google cannot start a plan.
- [ ] Owner: Razorpay test keys (O-04). Parked 2026-12-02: signup asks for business documents. Do it after the CA registers the company (M6-14).
- [ ] Owner: on the WELCOME PC, run `gh auth login` again and put the new `GEMINI_API_KEY` in `apps/web/.env.local`.
- [ ] Owner: decide on branch protection for `main`. It needs GitHub Pro (paid) or a public repo. Until then, merge only on a green CI run.
- [ ] Owner: meet one boxing coach and one S&C coach this week (the assignment in the design doc).

## Next
- [ ] Owner, before M4 (marketplace): confirm the payment provider (recommended Razorpay), set the fee %, refund and cancel terms, register the business and GST, and sign a coach agreement.
- [ ] Owner: decide on nutrition for fat-loss users (meal plans or calorie targets are out of v1 for now).

## Next (design)
- [ ] Owner: decide on Mobbin (optional).
- [ ] Later (owner, 2026-12-08): realistic 3D muscle render for lesson pages, like the Levels reference. Free route: Z-Anatomy `MuscularSystem100.fbx` (CC BY-SA 4.0, 37 MB, github.com/LluisV/Z-Anatomy) rendered in Blender as a grey base plus one mask per muscle, tinted in the browser. Keep the SVG on tiles. Paused: the owner stopped the download and will do it later.

## Done
- [x] 2026-12-09: Tried `/form-check` on a real squat video; the 1-rep miscount and the angle bug are fixed (PRs #107 to #111).
- [x] 2026-12-09: Approved the 5 boxing card texts (M0).
- [x] 2026-12-02: O-09: accepted the defaults for Q-01 to Q-15 (`docs/memory/decision-o09-defaults.md`).
- [x] 2026-12-02: Backups and the daily health alert live in `fitsphere-ops` (M6-12); invalid Vercel secret key found and replaced; auth rate limit and Confirm email set.
- [x] 2026-12-02: Owner setup: Gmail email, Turnstile, Sentry, Google sign-in, GitHub token and Gemini key rotated (session 19). PRs #90 to #92.
- [x] 2026-11-19: M3 Coach-Led Training done: milestone check and live-site QA (PR #39).
- [x] 2026-11-19: M3-16 in-app notifications and email switches (PR #38), live on production.
- [x] 2026-11-19: M3-14 feedback emails (PR #37); sending starts once Resend is set up.
- [x] 2026-11-19: M3-13 athlete detail, coach feedback and replies (PR #36), live on production.
- [x] 2026-11-19: M3-12 coach dashboard (PR #35), live on production.
- [x] 2026-11-19: Vercel project `fitsphere` live at https://fit-sphere-xi.vercel.app on production Supabase.
- [x] 2026-11-19: Production Supabase project `mxrwjhdqglozdxsgtjgw` (Mumbai) created; all 29 migrations pushed.
- [x] 2026-11-19: M3-11 progress pages, body weight log and New best (PR #34).
- [x] 2026-11-19: M3 review on LENOVO (Codex, Claude, Ponytail): nine fixes merged, incl. coach log access per program and private programs (PR #33).
- [x] 2026-11-19: M3-07 to M3-10: boxing player, set logger, done summaries and metrics (PRs #29 to #32).
- [x] 2026-11-19: M3-02 to M3-04 and M3-06: builder, invites, enrollments, Today (PRs #24 to #28).
- [x] 2026-11-13: M2 Library done: save and complete, skill path, coach editor, review queue, daily video check, milestone check (PRs #17 to #21).
- [x] 2026-11-13: M2-01 to M2-05: content schema, sample content, library, lesson pages and search (PRs #12 to #16).
- [x] 2026-11-13: PRs #1 to #11 merged; CI on main green.
- [x] 2026-11-13: Coach applications (M1-07, PR #10) and account with consents, download and delete (M1-08, PR #11).
- [x] 2026-11-12: App shells and route guards (M1-05, PR #8); admin people and roles (M1-06, PR #9).
- [x] 2026-11-12: Sign-up steps 1 to 4 (M1-03, M1-04; PRs #6, #7). No age limit; two AI consents with explicit yes/no.
- [x] 2026-11-12: Sign in with an email link or Google (M1-02, PR #5), reviewed by the planner, /code-review, a security scan and Codex.
- [x] 2026-11-12: /code-review high on M1-01; review fixes pushed to PR #4, CI green.
- [x] 2026-11-12: Identity schema with RLS, reviewed by the planner and /security-review (M1-01, PR #4).
- [x] 2026-11-12: Playwright e2e harness with seeded test users; e2e CI job (S0-07, PR #3).
- [x] 2026-11-12: Memory graph in `docs/memory/` with a Memory tab on the board (PR #2).
- [x] 2026-11-12: Installed Bun (gstack works) and the Codex CLI.
- [x] 2026-11-12: CI on GitHub Actions: verify and database jobs on every PR and push to main (S0-05, PR #1).
- [x] 2026-11-09: Local Supabase, migrations, pgTAP and typed client in `packages/db` (S0-04).
- [x] 2026-11-09: Design tokens and base components in `packages/ui` (S0-03).
- [x] 2026-11-05: Owner approved the plan, board and stack; Node upgraded.
- [x] 2026-11-05: Engineering plan and 79-task build board (setup plus M1 to M6).
- [x] 2026-11-05: Coach Marketplace designed, Phase 2 (11 new screens plus new Coaches and Coach profile, desktop and phone).
- [x] 2026-11-05: Gym & Fitness category designed (7 new screens, desktop and phone).
- [x] 2026-11-05: Phone versions of all screens (48) and the review fixes.
- [x] 2026-11-05: Full-site linked design, 47 screens (`docs/mockups/`).
- [x] 2026-11-04: Fight Camp mockups, 10 screens with demo data (`docs/mockups/`).
- [x] 2026-11-04: Compare 3 visual directions; owner chose Fight Camp.
- [x] 2026-11-04: Move the project folder to the Desktop.
- [x] 2026-11-04: Approve the v1 design doc (`docs/designs/fitsphere-v1.md`).
- [x] 2026-11-04: Save the full product brief (`docs/PRODUCT_BRIEF.md`).
- [x] 2026-11-04: Create the repo, scaffold the docs, and push to GitHub.
