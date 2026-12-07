# AI exercise demo videos: production kit

Owner decision (2026-12-07): the library gets short AI demo videos. Motion comes from reference clips of people performing the exercise (the owner picks them, including YouTube clips); a motion-transfer tool puts that motion on one consistent FitSphere AI athlete.

## Rules for every video
1. The reference clip is a motion guide only. No original footage, face, voice, logo or gym appears in the output.
2. The AI athlete never resembles the person in the reference clip.
3. Log every source in the table below before generating. Remove a video at once if a creator objects.
4. Prefer Creative Commons (CC BY) or permitted clips when a good one exists.
5. A coach approves the form of every video through the library review step before it goes live.
6. Every video carries the label "AI demo".

## The FitSphere athlete (one character for every video)
- Indian adult, mid-20s, athletic but ordinary build (not a bodybuilder), short dark hair.
- Plain charcoal t-shirt, black training shorts, white trainers. Hand wraps for boxing only. No logos or text.
- Setting: plain light-grey studio, matt floor, soft even light, no mirrors, no other people.
- Make 4 reference images of this athlete once (front, side, three-quarter, close-up), then reuse them for every generation.
- Second athlete (optional, later): a woman with the same style, so the library shows both.

## Output spec
- 6 seconds, looping cleanly (start and end in the same position), silent.
- Two views per exercise: front and side (90 degrees). Camera fixed at hip height, full body in frame with space around it.
- 1080 x 1080 (square) or 1080 x 1350, 30 fps. Exported as MP4.
- Name: `<exercise-slug>-<front|side>.mp4`, e.g. `goblet-squat-side.mp4`.

## Reference clip checklist
- One person, whole body visible, the camera mostly still.
- The view matches the output (front or side), or is close to it.
- Clean, correct reps at normal speed; 5 to 8 seconds is enough. Trim to the best 1 to 2 reps.
- Check the form against the library entry's cues before using it.

## Prompt template (motion transfer)
> Apply the motion from the reference video to the FitSphere athlete (reference images). Exercise: <name>. View: <front|side>, fixed camera at hip height, full body in frame. Setting: plain light-grey studio, soft even light, no other people. Keep the athlete's proportions, face and clothes identical to the references. Correct form: <2 to 3 key cues from the library entry>. Smooth, realistic speed. Loop: start and end in the same position. No text, no logos, no sound.

## Coach check (pass or redo)
- Form matches the library cues; no faults the cues warn against.
- Body is anatomically right (joints, hands, feet, equipment stays solid).
- The athlete looks the same as in the other videos.
- No trace of the reference clip's person, place or branding.

## Pilot (5 exercises x 2 views)
| Exercise | Reference clip (link) | Creator | Licence | Front | Side | Coach OK |
|---|---|---|---|---|---|---|
| Bodyweight squat | | | | | | |
| Push-up | | | | | | |
| Boxing stance and guard | | | | | | |
| Jab | | | | | | |
| Cross | | | | | | |

Pass mark: 4 of 5 exercises pass the coach check, then do the full library.

## Cost
Kling motion transfer at about $0.07 to $0.11 a second (verify the current price). Pilot: about $10 to $20 with retries. Full library (about 200 exercises, 2 views): about $500 to $800. The pilot needs the owner's yes ("spend nothing for now", 2026-11-20).

## Hosting
For now: upload to an unlisted FitSphere YouTube channel and link it in the library, like coach videos. Later: in-app video files (out of v1 scope today).
