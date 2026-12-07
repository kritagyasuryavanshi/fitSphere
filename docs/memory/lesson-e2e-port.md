---
name: lesson-e2e-port
type: lesson
description: 2026-12-07: local e2e must run on port 3000 when it is free; sign-up email links redirect to 127.0.0.1:3000, and the styleguide test only passes on a production build
updated: 2026-12-07
---

Areas: [[ci]], [[db]]. Found in [[session-21]] on [[env-kritagya-pc]].

**What happened.** Playwright ran with `E2E_PORT=3100`, copied from the other PCs, where an old `next start` holds port 3000. 49 of 264 tests failed. 23 of them were sign-up and welcome tests: the email link from the local inbox goes to `127.0.0.1:54321/auth/v1/verify` and then redirects to `site_url`, which `packages/db/supabase/config.toml` sets to `http://127.0.0.1:3000`. Nothing listened on 3000, so Chromium reported `ERR_CONNECTION_REFUSED` against the verify URL. That error points at the database API, but the API was healthy.

**Fix.** Use `E2E_PORT=3100` only when port 3000 is taken; then the sign-up tests fail for this reason, and are not real failures. Check first: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000` (`000` means free). Other failures in the first run came from 6 workers on this laptop; `--workers=2` (as in CI) passed them.

**Known local failure.** `smoke.spec.ts` "the styleguide is hidden in a production build" fails on every local run, because local Playwright uses `npm run dev`, which shows `/styleguide`. CI uses `npm run start` and passes it. Since PR #96 it skips unless `CI` is set.

**Also.** A command that ends in `| tail` reports `tail`'s exit code, not the tests'. Read the "N failed" line in the log.
