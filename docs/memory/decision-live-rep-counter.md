---
name: decision-live-rep-counter
type: decision
description: 2026-12-14: form check counts reps live with the camera, and each rep names the moment that fell short (bottom, top, way down) and the rep to copy
updated: 2026-12-19
---

# Live rep counter and per-rep moments

The owner asked on 2026-12-14 for a rep counter that says how many reps someone did and which rep, or which moment in it, could have been better. The video check already counted reps and flagged faults per rep, so this adds what was missing. Builds on [[decision-form-check-roadmap]] (an early part of Phase 4, live cues, and Phase 5, rep tracker) and [[decision-reference-exercises]].

- **Per-rep moments:** each fault in a rep now says where it showed and what went wrong, such as "Bottom: stopped above knee height" or "Way down: took 0.4 s, too fast". Every movement's spec has a `notes` entry per fault; Tempo and Consistency are built for all. The result card adds one sentence: the best rep to copy (clean, furthest range) and the rep that could have been better, with its moment. "Show me" on a note jumps to that moment.
- **Live mode:** "Count live with the camera" on `/form-check`. Front camera by default (the person sees the count), a 5-second countdown to step back, a big running count, the count said out loud (holds: every 10 seconds), a "Step back" hint when joints leave the frame, screen kept awake, auto stop at 2 minutes. On Stop, the same rules check the set (`trimIdle` drops the walk to and from the phone). Nothing is recorded: only pose points stay in memory, so "Show me" draws the stick figure at that moment.
- `liveCount` rereads the set a few times a second with the same rep rules (`findReps`), so the live count and the result agree. The shown count only goes up, since the side being read can settle mid-set.
- Same calibration gate: athletes see only calibrated movements in both modes.
- Not tested yet: a real phone camera (no camera or WebKit in the build session). Check on an iPhone in Safari and on Android: the countdown, the spoken count, and that counts match the reps done.
- **Merged 2026-12-19** (#152, squash 6d02c28) on the owner's yes, with CI green on head ff9afff. A real phone test is still open. See [[session-32]].
