---
name: env-production
type: environment
description: 2026-11-19: production hosting: Vercel project fitsphere (Mumbai functions) on Supabase mxrwjhdqglozdxsgtjgw (Mumbai)
updated: 2026-12-02
---

Set up in [[session-13]].

- **Site:** https://fit-sphere-xi.vercel.app. Vercel project `fitsphere` in team `kritagyasuryavanshis-projects`, Root Directory `apps/web`, Git `kritagyasuryavanshi/fitSphere`, production branch `main`. **Every merge or push to `main` deploys production.**
- **Functions:** pinned to `bom1` (Mumbai) in `apps/web/vercel.json` since PR #93 (2026-12-02). Before that they ran in `iad1` and `sfo1` ([[lesson-silent-job-failures]]).
- **Ops:** the private repo `kritagyasuryavanshi/fitsphere-ops` runs a daily job health check and a weekly encrypted, restore-tested backup (M6-12). Secrets there: `SUPABASE_DB_URL`, `BACKUP_PASSPHRASE`, `CRON_SECRET`.
- **Database:** Supabase `fitSphere`, ref `mxrwjhdqglozdxsgtjgw`, Mumbai, Free plan. Migrations go with `npx supabase db push --remote` from `packages/db` ([[lesson-supabase-remote-flag]]).
- **Vercel variables:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Production, Preview); `SUPABASE_SECRET_KEY` and `CRON_SECRET` (Production, sensitive). Since 2026-12-02 ([[session-19]]), Production also has `SMTP_USER`, `SMTP_PASS`, `NEXT_PUBLIC_SITE_URL` (`https://fit-sphere-xi.vercel.app`), `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SENTRY_DSN` and `SENTRY_DSN`.
- **Supabase Auth (2026-12-02):** custom SMTP through Gmail (`smtp.gmail.com`, port 465, app password), Turnstile captcha on, Google sign-in on, Site URL and redirect allow-list set to the Vercel domain only.
- **Sentry:** org `fitsphere-wr`, project `fitsphere-web`, EU region. Errors only, no tracing or replay; IP storage off. Source maps upload at build with `SENTRY_AUTH_TOKEN` (Vercel Production; passed through in `turbo.json`). The Sentry CLI is on the LENOVO PC (`~/.local/bin/sentry.exe`), signed in. `NEXT_PUBLIC_` values are baked in at build, so a change needs a redeploy.
- **Access from Claude Code:** the Vercel CLI uses the `VERCEL_TOKEN` user variable on the LENOVO PC (90-day expiry). `.claude/settings.json` puts Supabase push, link, projects and all Vercel commands on "ask", and denies remote resets and project deletion.
- **First admin:** the owner's account got `admin` by one SQL insert on 2026-11-19 (only an admin can grant roles, see [[db]]). Production reads: `npx supabase db query --remote --read-only "..."`. Writes need `--yes`; the owner should put `Bash(npx supabase db query --remote --yes*)` on "ask".
- **Open:** Supabase Auth URL configuration (site URL and redirect URLs) by the owner; the release gate in `TASKS.md` before real users.

Hub: [[project-overview]].
- **2026-11-27 check ([[session-18]]):** production still has only the four variables above; the email (`SMTP_USER`, `SMTP_PASS`), Turnstile, Sentry and `NEXT_PUBLIC_SITE_URL` keys are not set yet. The LENOVO PC's Vercel CLI is linked at the repo root.
