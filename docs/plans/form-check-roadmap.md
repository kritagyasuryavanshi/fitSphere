# Form check roadmap

Agreed 2026-12-10 after a three-round review by Claude and Codex (gpt-6-luna). Page: https://claude.ai/artifact/GP8drSt1yG4AAgCkXeRM1H
Decision note: `docs/memory/decision-form-check-roadmap.md`.

Rule: the rules in `apps/web/src/lib/form-check.ts` measure. Any AI only explains. Trust first, then size.

## The five phases

### 1. Trust (one PR, effort M)
- Fix `seek()` in `checker.tsx`: a timer win leaves the listener and can read a stale frame.
- Read frames by playback with `requestVideoFrameCallback` and the frame's `mediaTime`; keep the seek loop as fallback.
- Keep real timestamps. A rep with a gap over 0.30 s, or under 80% of expected frames, gets "couldn't see clearly", not a verdict.
- Rep guards: minimum 0.20 s per phase for punches, 0.30 s for strength; minimum swing 25 degrees.
- Admin "Save test clip" (desktop browser): downloads JSON with all 33 points at full precision, frame times, aspect, model and checker version, and per-fault labels. No video. Loaded as test fixtures.
- Report shows one fix first. Setup check in the first 2 seconds.

### 2. Calibrate (owner filming plus one PR, effort M)
- Owner films 10 clips per movement: 6 for calibration and 4 held out. Start with the 6 live and 4 boxing movements.
- Benchmark lite against full pose model, and raw against One Euro against a 3-frame median, on the stored clips.
- Offline smoothing must have no lag (forward-backward One Euro or centred). Live mode uses forward only.
  Starting One Euro values: 10 fps 1.0 / 0.04 / 1.0, 20 fps 1.5 / 0.04 / 1.0 (mincutoff, beta, dcutoff), on the angle signal.
- Replace fixed image offsets (form-check.ts 0.03 at :136, 0.12 at :272, 0.02 at :356) with ratios of torso length.
- Go-live bar changes from "5 of 6 by eye" to: per fault, no false praise on held-out clips; record rep count accuracy and silences.
- Form Check Lab (agreed with Codex 2026-12-10, second debate): an admin page with NO database. It loads the committed fixtures and scores them with the current rules, so it always matches CI. Per fault: misses (false praise), false alarms, couldn't see, each with its count; "unsure" labels are left out and counted. Wording: "Passed N owner clips (M held out). Not tested on other people." No go-live button. Mockup: https://claude.ai/artifact/HDu6vVtbAWUTFSVNzTwhni
- Clips: short (10 to 20 s), mostly one fault each, some subtle faults, varied setups. Owner clips only until launch: coach, tester and dataset clips need consent and licence checks and private storage.
- Open owner decision: the repo is public, so committed fixtures are public stick-figure points of the owner. Accept, or use a private repo.

### 3. AI coach (two PRs, effort M)
- Gemini gets movement, sport, level, rep count, per-rep numbers and findings text. Never video, frames or body points.
- It must not invent, upgrade or contradict a finding, call "no fault" "perfect", diagnose injury, or obey instructions in a follow-up.
- Short summary, one fix first, up to 2 lesson links, a follow-up box. If the AI fails, the rule report shows as today.
- Then: send the report to a coach, and save numeric progress (needs a table, so owner approval for production).

### 4. Live cues (effort L)
- Split `analyse()` into a step-by-step processor plus a final report, tested against stored clips.
- Camera mode with spoken cues, at most one every 2 seconds, mute button. Kept after Phase 2: a wrong spoken cue in a demo hurts more than none.

### 5. Coverage (batches, effort L)
- Boxing: rear uppercut, slip, pivot, skipping, guard push-up, then one-two and footwork. Each through the same clip tests.
- Stance setting (orthodox or southpaw) so findings name the right hand. Test gloved clips early.
- "Rep tracker" (count, tempo, range against the best rep in the clip), labelled "not a form check", for exercises with no pattern.
- Hindi findings, earlier if demos need it.
- Not checkable: heavy bag, warm-up, cool-down, Olympic lifts, sprints, sparring.

## Biggest risk
Ten clips the owner films and labels are a start, not proof for every body, phone and angle. Keep "calibrated" narrow and grow the clip set.

## Replaced
The earlier accuracy prompt (full model, 20 fps by seeking, 3-frame mean on points) is replaced by Phases 1 and 2.

## Phase 1 prompt

```
fit

Task: form check Phase 1, "Trust". Feature track, one PR. Plan: the Form Check Roadmap artifact (Claude + Codex review, 2026-12-10).
Rule: the rules measure; nothing here changes rule thresholds, the pose model or adds smoothing (those are Phase 2).

Files: apps/web/src/app/(public)/form-check/checker.tsx, apps/web/src/lib/form-check.ts, apps/web/src/lib/form-check.test.ts, e2e/form-check.spec.ts.

1. Frame reading. seek() (checker.tsx ~53-59) can let the 3 s timer win, leave the listener attached and read a stale frame.
   - Sample by playback: muted, playbackRate 0.5, requestVideoFrameCallback; run detectForVideo inside the callback with
     metadata.mediaTime (ms) as the timestamp. Frames are pushed with their real time; dropped frames are gaps, not errors.
   - Fallback where rVFC is missing: the seek loop, with seek() fixed to remove its listener on timeout and to mark that frame as a gap.
   - Record in the PR: time to read a 60 s clip, before and after, on the owner's phone.

2. Gaps and abstain (test first). In analyse(): a rep in progress with a gap over 0.30 s between usable frames, or under 80%
   of expected frames in either half, gets no verdict: list it as "couldn't see clearly" and leave it out of fault counts.

3. Rep guards (test first): minimum 0.20 s per phase for jab/cross/lead-hook, 0.30 s for the rest, and a minimum swing of 25 degrees
   (in signal units for lead-hook) on top of the rest/work zones. Write a jitter test that counts a false rep today; watch it fail.

4. Store clips as fixtures. Admin-only "Save test clip" button after a check: the admin picks kind (good|bad) and, per fault of the movement,
   present|absent|unsure, plus subtle and final (held-out) flags, then it downloads <movement>-<kind>-<n>.json:
   {schema:1, movement, view, aspect, model, checkerVersion, frames:[{t,pose}] with all 33 points at full precision, labels}. No video. Add a test helper that loads fixtures from
   apps/web/src/lib/__fixtures__/form-check/ and asserts the report against the labels per fault (a miss on a present fault fails; unsure is skipped). Commit no fixtures yet; add one synthetic example.

5. Report: show the single most important fault first with its Show me and tip; fold the other findings below.

6. Setup check: after the first 2 s of frames, if the body is cut off or the camera view does not match the movement (side vs front),
   stop and say so before reading the rest.

Done when: npm run verify passes; new tests failed before and pass after; e2e form-check.spec.ts passes; PR open with the timing numbers.
Out of scope: lite to full, smoothing, scale ratios, AI, live mode, new movements. Do not deploy.
Follow the repo CLAUDE.md end-of-session routine.
```
