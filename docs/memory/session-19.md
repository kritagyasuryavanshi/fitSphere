---
name: session-19
type: session
description: 2026-12-02: owner setup day: Gmail email, Turnstile, Sentry, Google sign-in, key rotation; PRs #90 to #92
updated: 2026-12-02
date: 2026-12-02
pc: lenovo
---

Follows [[session-18]]. Touched: [[env-production]], [[lesson-invite-gate-owner]], [[lesson-silent-job-failures]], [[decision-o09-defaults]].

## Owner setup, all live on production
- **Email:** Gmail SMTP in Vercel and in Supabase Auth. The first try failed with Gmail error 534: the browser had autofilled the normal Google password. An app password fixed it. Emails land in spam until a domain and Resend exist.
- **Turnstile:** the site key is in Vercel, and captcha is on in Supabase Auth. The first test failed with "no captcha_token found": the invisible check takes a second or two, and the form could send first. PR #90 makes the sign-in button wait for the token ("Checking…").
- **Sentry:** set up through the Sentry CLI handoff. Org `fitsphere-wr`, project `fitsphere-web`, EU. A test error thrown on the live site arrived as FITSPHERE-WEB-1. Source maps are not uploaded, so production frames are minified.
- **Google sign-in:** a Google Cloud OAuth client (consent screen published) and the Google provider in Supabase. It works; Supabase links it to the same user by email.
- **Keys rotated:** the GitHub CLI token (revoked and logged in again here; the WELCOME PC must run `gh auth login` again) and the Gemini key (new one in `apps/web/.env.local` here; the WELCOME PC still has the old one).
- **Razorpay:** parked. Signup asks for business documents the owner does not have yet. It waits on company registration (M6-14).

## Code
- PR #90: the sign-in button waits for the Turnstile token.
- PR #91: the check-email button now reads "Signed in? Continue to FitSphere".
- PR #92: three ghost buttons sat on white panels and were invisible (Today, not-invited, under-18). They use the light style now.

## Ops (M6-12), done
- The private repo `kritagyasuryavanshi/fitsphere-ops` holds the workflow, with the secrets `SUPABASE_DB_URL`, `BACKUP_PASSPHRASE` and `CRON_SECRET`. The owner reset the database password and rotated `CRON_SECRET` (in Vercel too).
- The test restore needed three fixes, now in `docs/ops/ops.yml`: drop the hosted-only `pg_attver` column option in the test copy, use the latest Supabase CLI (newer auth tables), and restore as `supabase_admin` (storage tables). Run 4 restored all 61 tables with the money invariants holding.
- The health check found the invalid secret key: [[lesson-silent-job-failures]]. After the fix it answers 200.
- Supabase Auth: email rate limit 30 per hour, Confirm email on.
- PR #93 pins Vercel functions to Mumbai (`bom1`).

## Board
- M6-11 (sign-in release gate) and S0-08 (Sentry) are done. O-02 and O-11 are in progress, and O-04 is blocked on the company registration.
- The S0-08 hand check found Sentry storing the visitor's IP and city, taken from the connection. "Prevent storing IP addresses" is now on in the project. The test issue still holds the owner's IP; the owner deletes it in Sentry.

## Decisions
- O-09: the owner accepted the defaults for Q-01 to Q-15: [[decision-o09-defaults]].
- PR #93 merged: functions run in Mumbai.

## Readable Sentry errors
- PR #94 wraps `next.config.ts` in `withSentryConfig`; PR #95 adds `SENTRY_AUTH_TOKEN` to `passThroughEnv` in `turbo.json`. Turborepo's strict env mode hid the token from the Vercel build until then: the build log lists every variable missing from `turbo.json`.
- Checked: the build log says "Successfully uploaded source maps", Sentry holds 2 artifact bundles, the live JS carries debug IDs, and the `.map` files are not public (403).
- The build warns that `onRouterTransitionStart` is missing. That hook only serves navigation tracing, which is off on purpose.

## Found
- The owner hit the invite gate on their own account. See [[lesson-invite-gate-owner]].
- `/doctor` turned off unused plugins and context7 on this PC. Backups of both settings files: `~/.claude/settings.json.bak-doctor`, `~/.claude.json.bak-doctor`.
