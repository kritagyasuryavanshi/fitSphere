---
name: session-24
type: session
description: 2026-12-08: CI retries local Supabase start
updated: 2026-12-08
date: 2026-12-08
pc: kritagya
---

Follows [[session-23]]. Touched: [[lesson-merge-checks-head-sha]], [[decision-reference-exercises]].

## Done
- PR #103 (session 23 memory wrap) merged on green CI.
- PR #104 merged on green CI for head e7fa8c4: the `db:start` step in `ci.yml` (db, e2e) and `perf.yml` now tries 3 times. Between tries it runs `supabase stop --no-backup` in `packages/db` and waits 20 s. This answers the two `supabase start` flakes in session 23.

- PR #105 merged: the home app band captions line up under the staggered phones.
- PR #106 merged: the Reference tier, 875 exercises at `/exercises`.
- The AI form check is built at `/form-check` (on the phone, 6 movements); Codex reviewed it once ([[decision-reference-exercises]]).
- The owner chose the on-phone AI form check (no uploads) and a Reference tier for "all the exercises": [[decision-reference-exercises]]. The Reference tier is built: 875 exercises at `/exercises`.

## Bugs and errors
- Inside `<Suspense>`, `notFound()` streams a not-found page with status 200; `dynamicParams` is not allowed with `cacheComponents`. The lesson pages work the same way, so tests check the heading, not the status.
- Playwright `setInputFiles` before hydration does nothing: wait for `networkidle` first.
- Switching branches can leave stale `.next/dev/types`; delete `.next` if the build names a page from another branch.
- Local "Something went wrong" on home: Docker was not running, so the local database was down. Start Docker Desktop first.
- `e2e/links.spec.ts` took about 28 s of its 30 s limit on this PC; it now has 60 s.
- `npm run db:stop -- --no-backup` from the root does not reach supabase: the root script adds `-w`, so npm takes the flag. Call `npx supabase stop` in `packages/db` instead.

## Next
- The owner tries `/form-check` on a phone with a real set, including one deliberately bad rep, and reports what it said.
- The retry path is untested until a real flake happens. If a job still fails after 3 tries, the cause is lasting, not a flake.
- Owner items stay the same: invite testers, a domain, rotate the Gemini key.
