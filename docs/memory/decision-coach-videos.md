---
name: decision-coach-videos
type: decision
description: 2026-12-15: a coach shares a YouTube video with their own athletes without a review; phone uploads were built, then dropped
updated: 2026-12-15
---

# Coach videos

The owner found adding a lesson too complicated. Now a coach pastes a YouTube link, adds a title and what it trains, and uses it in their programs at once. A lesson for everyone keeps its full form and its review. This keeps [[decision-pwa-stack]]. Migration `20270115000000_coach_videos.sql`, PR #153.

- **The row:** `content_items` with `athletes_only = true`. Its status stays `draft`, so every public page, search and the AI ignore it.
- **Who sees it on FitSphere:** the coach, athletes now in a program that uses it, and admins (`in_my_program`). Codex found that an athlete who left could still open it; now a leaver keeps only the name of what they logged (`in_my_logs`). The raw API still gives that leaver the YouTube id, accepted because they already watched it.
- **On YouTube** anyone with the link can watch. The form suggests Unlisted.
- **Label and reports:** "From your coach, not reviewed by FitSphere", with a report button. The coach or an admin removes it, at `/admin/videos` or from the report.

## Phone uploads: built, then dropped
The owner has no card (Cloudflare R2 has a checkout) and chose YouTube only on 2026-12-15. Do not offer it again unless the owner asks. The working code is in commit `e96acc0`: the phone shrinks the video, then a signed link sends it to S3 storage. Backblaze B2 needs no card and stores 10 GB for free, but free downloads are only 3 times what is stored.

**Removal sticks (2026-12-15):** Codex found that a coach could restore an admin-removed video through `save_content_draft` or `save_content_demo`. Both now reject `athletes_only` rows. Test: `coach_videos_test.sql`, tests 34 and 35.

A lawyer should look at videos that go out without a review. Next idea: the shorter 3-step page for public lessons.

See [[programs]].
