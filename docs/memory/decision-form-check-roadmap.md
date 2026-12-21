---
name: decision-form-check-roadmap
type: decision
description: 2026-12-10: five-phase form check roadmap (trust, calibrate, AI coach, live cues, coverage), reviewed with Codex
updated: 2026-12-22
---

# Form check roadmap

The owner wants AI form check as the main selling point, with an "AI brain". Claude and Codex reviewed the code over three rounds on 2026-12-10 and agreed this order. Full plan and the Phase 1 prompt: `docs/plans/form-check-roadmap.md`. Page: https://claude.ai/artifact/GP8drSt1yG4AAgCkXeRM1H

1. **Trust:** reliable frame reading, gaps and "couldn't see clearly", rep guards, stored clip fixtures, one fix first, setup check.
2. **Calibrate:** 10 clips per movement (6 plus 4 held out); benchmark the full model and smoothing on them; scale-free rules.
3. **AI coach:** Gemini explains findings only, never adds or removes one; then coach sharing and saved progress.
4. **Live cues:** step-by-step analyser, then spoken cues.
5. **Coverage:** boxing batch, stance setting, "Rep tracker", Hindi.

- Why this order: a wrong result explained by AI, sent to a coach or spoken aloud spreads the error. Accuracy comes first.
- Codex's biggest risk: owner-labelled clips are not proof for everyone. Keep "calibrated" narrow.
- Rules stay: the rules measure; video never leaves the phone; Gemini free tier until launch, then a paid key (TASKS.md).
- Market: other AI form apps exist (mostly iPhone). FitSphere's edge is AI check plus a real coach, on Android and the web.
- The owner starts Phase 1 after the design PRs (#134, #135) merge. Builds on [[decision-form-check-more]] and [[ai-assistant]].
- Second debate (2026-12-10): the owner's Form Check Lab idea is kept without a database. Fixtures in the repo are the one source of truth; the lab page only shows them scored with current rules. Labels are per fault. Rules plus calibration stay the method; a trained model waits for many varied clips. Open: public repo or private for fixtures.

**Phase 1 built (2026-12-10, PR #142, [[session-28]]):** playback reading with real frame times, the first frame read while paused (the model's slow first detection skipped the first rep otherwise), abstain on gaps, rep guards (the swing counts from the most rested reading, not the zone edge), the setup check, one fix first, and the admin "Save test clip" fixture download with a test helper. Desktop timing on a 7 s clip: seek 72 frames in 14.5 s, playback about 98 frames in 18 s. Phone timing still to measure. Codex's two findings were rejected: stopping on a cut-off head or arms would make false stops, and rep numbers count only real reps.

**Phone test and speed (2026-12-11, PR #143):** the owner's phone read a 39.4 s squat clip in 79.3 s, 932 frames, 10/10 clean reps. Half-speed playback set the time, not the phone. The checker now times 3 detections on the paused first frame and plays at normal speed at 15 or more frames a second, else half speed. Confirmed 2026-12-11 on the owner's phone: a 39.3 s squat clip read in 39.8 s at normal speed, 660 frames (about 17 per second of video), 11/11 clean.

**Clip privacy (2026-12-11):** the owner decided test-clip fixtures may sit in the public repo: stick-figure points only, never video. Clips from coaches or testers still need consent and private storage.

**Live rep counter (2026-12-14):** the owner asked for live rep counting with per-rep feedback ahead of the Phase 2 clips: see [[decision-live-rep-counter]].

**Prompt-post ideas (2026-12-18, #173, [[session-30]]):** from an Instagram carousel of 7 Claude prompts. Added: 3 tracking stills of one rep (start, turning point, end, drawn on the phone from a hidden video copy), frames clearly seen out of frames read, total time per rep, and the first vs last rep lifting time when it changes by 15% or more (no fatigue claim). Rejected: a 0-100 score (false precision in 2D), inches from height, bar speed (we track the body, not the bar), and the ideal-rep ghost. Deferred to Phase 3: PDF report and MP4 export. Codex also flagged lead hook's signal shown as degrees: fix it before lead hook goes live.

**Adaptive recorded checker (2026-12-18/19, #174 to #177, built by Codex, [[session-33]]):** recorded clips now use an adaptive worker by default (#177): on iOS one CPU worker is prepared after the clip is picked, speed is capped (2x for controlled lifts, 1x for fast ones), uncertain reps are rechecked with a fresh tracker, and dropped video samples get one slower retry. Scoring rules and thresholds did not change. The owner's iPhone 13 counted 11 of 11 squats twice on it. Rollback without a deploy: Vercel env `FITSPHERE_RECORDED_MODE=compatibility`. Diagnostics stay opt-in: `/form-check?trial=1`, `trial=2`, `trial=3`, and `#phone-audit`. Stricter range-of-motion rules sit only in `?trial=rom`, because borderline extension varied between replays. The live camera counter ([[decision-live-rep-counter]]) still uses the old rules. The pose model still loads from Google Storage. Code: `lib/recorded-check.ts`, `lib/adaptive-video.ts`, `app/(public)/phone-run.ts`.
