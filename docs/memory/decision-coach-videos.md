---
name: decision-coach-videos
type: decision
description: 2026-12-15: coaches upload videos from the phone to Cloudflare R2, and can share them with their own athletes without a review
updated: 2026-12-15
---

# Coach videos

The owner found lesson-making too complicated: a coach had to upload to YouTube first, then paste a link. The owner approved free uploads on Cloudflare R2, videos for own athletes without a review, and YouTube as the second option. This extends [[decision-pwa-stack]]. Migration `20270115000000_coach_videos.sql`.

- **Why R2:** 10 GB stored for free, and watching costs nothing. Supabase's free plan shares 1 GB and 5 GB of traffic with the whole site. Cloudflare Stream and Mux cost money.
- **Two kinds:** a lesson for everyone keeps its review. A video "for my athletes" needs a video, a title and what it trains. It is a `content_items` row with `athletes_only = true` whose status stays `draft`, so every public page, search and the AI ignore it.
- **Who watches:** the coach, athletes now in a program that uses it, and admins. SQL `video_file(item)` is the one rule. Codex found that an athlete who left could still open a YouTube one; now a leaver keeps only the name of what they logged.
- **Upload path:** the phone shrinks the video (`lib/shrink-video.ts`, Mediabunny, MPL-2.0, unchanged) to 720p H.264 and drops its location. The server signs a link for that exact size and type (`lib/video-storage.ts`). No video passes through Vercel.
- **Limits:** 1 minute and 20 MB a video, 20 uploads a coach a day, and no new uploads past 9 GB.
- **Removal:** the coach, or an admin from `/admin/videos` or a report. It closes at once; the daily `check-videos` job deletes the file.
- **Off until the keys exist:** without the four `VIDEO_*` variables a coach sees only the YouTube link.

## Owner: turn R2 on
1. Cloudflare dashboard, R2: turn it on. It can ask for a card. The free part is 10 GB.
2. Create a bucket, for example `fitsphere-videos`. Keep it private.
3. Bucket, Settings, CORS policy: `[{"AllowedOrigins":["https://fit-sphere-xi.vercel.app"],"AllowedMethods":["PUT"],"AllowedHeaders":["content-type"],"MaxAgeSeconds":3600}]`. A new domain must be added here too.
4. R2, API tokens: create one with "Object Read & Write" for this bucket only.
5. Vercel, Environment Variables, Production only: `VIDEO_BUCKET_URL` = `https://<bucket>.<account id>.r2.cloudflarestorage.com`, `VIDEO_KEY_ID`, `VIDEO_KEY_SECRET` (sensitive). Then redeploy. `VIDEO_REGION` is not needed: it defaults to `auto`.

## Not checked
- Real R2: the tests use the local Supabase storage, which checks the same S3 signatures.
- A real iPhone. An iPhone-like file (4K HEVC, 61 MB, 20 s) became 720 x 1280 in 4 s in Chrome on a PC. A browser that cannot shrink says so and offers the YouTube link.

Next: the shorter 3-step page for public lessons. A lawyer should look at videos that go out without a review.

See [[programs]].
