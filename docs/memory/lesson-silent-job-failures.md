---
name: lesson-silent-job-failures
type: lesson
description: 2026-12-02: the Vercel SUPABASE_SECRET_KEY was invalid, so every daily job failed silently from setup until the M6-12 health check caught it
updated: 2026-12-02
---

Areas: [[db]], [[ci]]. Found in [[session-19]].

**What happened.** Production's `SUPABASE_SECRET_KEY` in Vercel was rejected by Supabase ("Invalid API key"). Every step of `/api/cron/send-emails` and `/api/cron/check-videos` failed, and so did `record_job`, so `job_runs` stayed `NULL`. Sign-in kept working because it uses the publishable key. Nothing alerted anyone: the routes only log errors, and the health check in `fitsphere-ops` did not exist yet.

**How it was found.** The first `fitsphere-ops` health run answered 503. `job_runs` was all `NULL`. The Vercel request logs (`vercel --scope <team> logs --project <id> --since 15m`) showed "Invalid API key" on every step.

**Fix.** A new `sb_secret_` key from Supabase → Project Settings → API Keys, put in Vercel, then a redeploy. A manual run of both jobs returned 200, and the health check passed.

**How to apply.**
- After any change to Vercel keys, run both cron jobs by hand and then the Ops health workflow (`gh workflow run Ops -R kritagyasuryavanshi/fitsphere-ops -f job=health`).
- A test right after a redeploy can hit the previous deployment for a few seconds. Check that the request's deploymentId is the newest.
- Production functions ran in `iad1` and `sfo1`, not `bom1` as this memory said. PR #93 pins `regions: ["bom1"]` in `apps/web/vercel.json`.
