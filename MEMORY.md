# fitSphere: Project Memory

Current state only, as of 2026-12-22. Replace lines here when they change; do not add a history. The history is in the session notes and, before 2026-12-22, in `docs/memory/state-log-2026.md`.
Other notes: `docs/memory/INDEX.md`. Owner items: `TASKS.md`. Board: https://claude.ai/artifact/BPCG8ghatzZkV7v1haJ1z1

## Where we are
- **Phase:** M6 launch, step 1, an invite-only 18+ beta (`docs/memory/decision-m6-launch.md`). Launch is free. The first testers are still to be invited.
- **Live site:** https://fit-sphere-xi.vercel.app. PRs up to #177 are merged.
- **Open PRs, no migrations, waiting for the owner's "merge":** #178 stops the next-load suggestion from passing 500 kg. #179 adds the 3D body at `/exercises/body` (preview: https://claude.ai/artifact/RYoSh7Ba5EXmn6XHp7aNrW).
- **Last session note:** `docs/memory/session-34.md`.

## Live features (notes in `docs/memory/`)
- **Form check** at `/form-check`: squat, deadlift, push-up, overhead press, lunge and jab. Recorded clips use the adaptive checker by default (#177); the owner's iPhone 13 counted 11 of 11 squats twice. Rollback: Vercel env `FITSPHERE_RECORDED_MODE=compatibility`. Strict range rules only at `?trial=rom`. `decision-form-check-roadmap.md`
- **Live rep counter** (#152): "Count live with the camera" on `/form-check`. `decision-live-rep-counter.md`
- **9 more movements**, admins only until each gets 5 of 6 clips right on `/form-check/calibrate`. `decision-form-check-more.md`
- **Free starter plans:** Build Your Base (gym and home), Gym Foundations v2, Boxing Foundations. `decision-starter-plans-v2.md`
- **Coaches:** programs, invite-link sign-up, program and week copy, percent loads and best lifts, YouTube videos for their own athletes. `programs.md`, `decision-coach-link-signup.md`, `decision-percent-loads.md`, `decision-coach-videos.md`
- **Library:** boxing, S&C and gym lessons, 875 reference exercises at `/exercises`, nutrition guides. `decision-new-user-path.md`, `decision-reference-exercises.md`
- **Owner dashboard** at `/admin`; invites at `/admin/people`. `decision-owner-dashboard.md`
- **Switched off:** Ask AI (`ASK_AI_VISIBLE = false`, `decision-ask-ai-hidden.md`); hiring, chat and first checkout (`app_settings.marketplace_open`); open sign-up (`app_settings.signups_open`).

## Production facts (`docs/memory/env-production.md`)
- Every push to `main` deploys Vercel project `fitsphere` (Mumbai, `bom1`).
- Supabase project `mxrwjhdqglozdxsgtjgw` (Mumbai, Free plan). The last migration is `20270120000000`. Push from `packages/db` with `--remote`, after the owner's yes and a dry run.
- Vercel production variables: the Supabase pair, `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `SMTP_USER`, `SMTP_PASS`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, and since 2026-12-09 the Gemini pair (`AI_PROVIDER`, `GEMINI_API_KEY`).
- Email goes through Gmail and lands in spam until there is a domain. Backups and the daily job health check run in the private repo `fitsphere-ops`.
- The repo is public. Production has a demo coach, "Arjun Mehta (demo)": remove it before real launch with `docs/ops/demo-data-remove.sql`.

## Money terms (owner, 2026-11-20; O-05)
- Platform fee 15% (`fee_bps=1500`); FitSphere pays the gateway fee from it.
- Full refund within 7 days of the first payment, none on renewals. 1:1 sessions are refundable up to 24 hours before.
- Coach payouts are held 7 days after payment; a session payout until the later of that and 24 hours before the session.
- Payments are parked. Razorpay Route needs more than ₹40 lakh turnover, so the plan is to ask Cashfree for Easy Split. `marketplace.md`

## Owner choices that still hold
- Spend nothing for now. Merges and production migrations need the owner's yes each time.
- Coach videos are YouTube only. No meal plans or calorie targets. No source credits on the starter plans.
- Claude writes and publishes movement cards without a text review (2026-12-09). They say "Reviewed by FitSphere", never "Coach-verified".
- Form check video never leaves the phone. The owner's stick-figure test clips may be public; coach or tester clips need consent and private storage.
- Delete nothing on the LENOVO PC.

## Open
- **Owner decisions:** should a coach's fixed load beat the +2.5 kg suggestion; commit `AI-COLLAB` or keep it local. More in `docs/memory/owner-decisions.md`.
- **Not checked:** the live counter on a real iPhone (Safari) and Android phone; the Log set button position on a phone; a real sign-up through a coach link, by email and by Google; percent loads signed in on the live site.
- **Small code items:** typed reps are lost if the set logger remounts after a failed save; fix lead hook's signal, shown as degrees, before it goes live.
- **Waiting:** M4-09b, M4-11b, M4-13 phase b and M4-16 on payments; M5-05 judge run on Ask AI's return; M6-02 on the lawyer; M6-14 on the CA; M6-08 on the domain (O-11) and release approval.

## Next step
1. Owner: say "merge" for #178 and #179, try the form check and live counter on a phone, then invite the first 3 to 5 testers.
2. Form check Phase 2: the owner films 10 clips per movement with "Save test clip"; Claude calibrates from them.
3. A few days after testers start, read Sentry and the `fitsphere-ops` runs.
