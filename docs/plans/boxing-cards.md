# Build spec: boxing movement cards

Status: draft, 2026-12-09. The owner's decisions are in `docs/memory/decision-movement-cards.md`. The planner (Fable) wrote this spec, and Claude checked its claims against the code.

Track: **Feature**, in four milestones. M1 and M2 ship to production together, after the owner says yes to `db push --remote`. M3 and M4 can each ship alone after that.

## Findings that shaped the spec
1. **A `faults` column already exists.** `content_items.faults` is a jsonb list of up to 6 `{wrong, right}` pairs, and `positions` holds up to 4 `{label, cue, at}`. Both are in `packages/db/supabase/migrations/20270101000000_lesson_demo.sql`. The lesson page shows them as "Do this, not that". The owner chose a new table, so a card's table rows replace the jsonb pairs on the page (D3).
2. **Approval would need a false tick.** `reviewChecks` includes "Steps match the video" and "Video is public and plays" (`apps/web/src/app/(reviewer)/review/checks.ts`). Every check must be ticked before approval. The cards have no video.
3. **The lesson page would call a card a sample.** When `author_id` is null, the page shows "Sample items are placeholders…" (`apps/web/src/app/(public)/learn/[category]/[slug]/page.tsx`).
4. **Fault words are not searchable.** `search` is a generated column built from title, summary, mistakes and safety (`20261113400000_search.sql`). So the fault names must also go into `mistakes`, or the AI guide never finds a card for "my elbows flare".
5. **Angles were skewed on phone video. Fixed in PR #111.** The model gives x as a share of the frame width and y as a share of the height. `analyse()` now takes the video's width ÷ height and scales x first. All new checks rely on this.

## 1. Data model (migration `2027xxxx_movement_cards.sql`)

**Reused columns:**
- `content_steps` holds the setup (step 1) and the steps.
- `safety` holds the safety note.
- `dose` holds the beginner dose as `{label, value, note}` rows. The AI may quote dose numbers, so they must live here.
- `mistakes` holds a short summary that names every fault, for search.
- `content_links` keeps the prerequisite chain: stance → guard → jab → cross, and guard → slip.

**New tables:**

```sql
create type public.content_note_kind as enum ('cue','drill','easier','harder');
create table public.content_notes (
  item_id uuid not null references public.content_items(id) on delete cascade,
  kind public.content_note_kind not null,
  position smallint not null check (position between 1 and 10),
  title text check (char_length(btrim(title)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 300),
  primary key (item_id, kind, position));
create table public.content_faults (
  item_id uuid not null references public.content_items(id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  looks_like text not null check (char_length(btrim(looks_like)) between 1 and 300),
  cue text not null check (char_length(btrim(cue)) between 1 and 160),
  fix text not null check (char_length(btrim(fix)) between 1 and 400),
  check_id text check (check_id ~ '^[a-z]+(-[a-z]+)*\.[a-z_]+$'),
  primary key (item_id, position));
create unique index on public.content_faults (item_id, check_id) where check_id is not null;
```

- **Access:** copy the grants and RLS from `20261113000000_content.sql`. Each child table has a select policy that follows its item: `exists (select 1 from content_items i where i.id = item_id)`.
- **Seed:** one function updates the 5 slugs in place, only `where is_sample`. A slug that is already non-sample is skipped with a notice, so a coach's work is never overwritten.
  - Each updated row gets `is_sample=false`, `status='in_review'`, a null author, null reviewer and null `published_at`, and the new text.
  - The function replaces the steps, notes and faults. The links stay as they are.
- **Review:** `review_content` needs no change. It passes with a null author. When the owner approves an `in_review` card, it becomes `published`.
  - A card sent back has no editor, so the fix is a follow-up migration. This is why the owner checks the text first (M0).
  - `reviewChecks` becomes `checksFor(hasVideo)`. The 2 video checks drop out when `video_id` is null.
- **AI guide:**
  - Recreate `retrieve_for_ai` with one more column, `coaching`. It holds the cues, then one line per fault (looks like, cue, fix), then the drills, easier and harder versions.
  - `apps/web/src/lib/ai/answer.ts` adds `coaching` to the sources JSON and to the number check.
  - Regenerate the database types.
- **Test change:** scope `packages/db/supabase/tests/sample_content_test.sql` lines 8-9 so they exclude the 5 card slugs.

## 2. Lesson page and review page
- **One shared component.** A `CardSections` component goes on both the lesson page and `review/[id]`, so the owner approves exactly what users see. `lessonBySlug` (`apps/web/src/lib/content.ts`) also loads the notes and faults.
- **Section order:** Step by step → Key cues → Common faults (What it looks like / Cue / How to fix) → Drills → Easier / Harder → Safety → Dose. The fault rows replace the jsonb "Do this, not that" block and the `mistakes` paragraph.
- **Form check link.** Add `stance`, `guard`, `jab` and `cross` to `movements[].slugs`. The page then shows the volt `/form-check?m=…` link, as exercise pages do.
- **Label (D1).** With no coach author and not a sample, the card says "Reviewed by FitSphere" and "Written by FitSphere · Reviewed by {name}", not "Coach-verified".

## 3. Form check
**Hold mode** for stance and guard: `mode: 'hold'` specs, judged over every frame where the joints are seen.
- The checker needs at least 3 s seen. It reads 10 fps, up to 15 s, and asks the user to hold for 10 s.
- A check fails when it is false in more than 25% of the held frames. "Show me" goes to the start of the longest failing run.
- The report shows "Held well N of M s" instead of the rep tiles.
- Filming the wrong way gives an error that explains how to film. Guard is filmed front on; stance is filmed side on.
- Each movement gets its own filming tips.

Units: T is the torso length, from the middle of the shoulders to the middle of the hips. W is the shoulder width in a front view.

**Stance, filmed side on:**

| check_id | Measure | Threshold |
|---|---|---|
| `stance.length` | ankle gap along x ÷ T | fault below 0.5 or above 1.4 |
| `stance.knees` | median knee angle, both legs | fault above 168°; calibrate first |
| `stance.balance` | hip centre between the ankles, from rear 0 to lead 1 | fault below 0.3 or above 0.75 |

**Guard, filmed front on ("the camera is your opponent"):**

| check_id | Measure | Threshold |
|---|---|---|
| `guard.hands` | each wrist's height against the shoulder line and the nose | fault when it sits below 40% of the way from shoulders to nose, about chin level |
| `guard.elbows` | how far each elbow sits outside its shoulder | fault when more than 0.15 W outside |

**Jab and cross:**
- They run at 30 fps, with a 15 s cap. That is 450 frames, fewer than today's 600.
- `FPS` and `MAX_SECONDS` become values each movement sets.
- A jab lasts about 0.15 to 0.25 s, so 10 fps sees only 1 or 2 frames of it.

| check_id | Measure |
|---|---|
| `jab.reach` / `cross.reach` | peak elbow angle below 155° (the existing rule) |
| `jab.rear_hand` / `cross.lead_hand` | the other wrist more than 0.03 below its shoulder; only where that hand is seen |
| `jab.return` | the punching wrist drops more than 0.1 T below the shoulder on the way back |
| `cross.turn` | the rear shoulder moves forward less than 0.2 T from start to peak. This is a stand-in for hip turn and the weakest check. |

**One camera cannot measure these,** so the card keeps them as faults with no camera check:
- chin up;
- feet in one line;
- lead hand too far out;
- rear heel flat;
- the slip.

**Card text in the report (in M3):**
- The `/form-check` server page loads `check_id → {cue, fix}` from published cards and passes it to the checker.
- The report's tip is the card's fix when there is one. Otherwise it is the fallback text in the code.
- A parity test matches the migration's `check_id` values to the ones exported from `form-check.ts`.

## 4. Content outline (M0: the owner checks this before Claude drafts)
All text is original, not copied from books or videos. Every card has 3-5 cues, 3-5 faults, 1-2 drills, an easier and a harder version, safety notes and a beginner dose.

- **Stance.** Cues: railway tracks, not a tightrope · soft knees · weight on the balls of the feet · rear heel up · chin down, shoulders loose.
  - Faults: feet in one line · stance too short or too long (`stance.length`) · straight legs (`stance.knees`) · weight stuck on one foot (`stance.balance`) · flat rear heel.
  - Dose: 3 × 30 s holds, then 2 × 1 min of moving.
- **Guard.** Cues: gloves at the cheekbones · elbows on the ribs · chin down, eyes up · lead hand a little forward · breathe out, shoulders loose.
  - Faults: hands drop (`guard.hands`) · elbows flare (`guard.elbows`) · chin up · hands too far out · shrugged shoulders.
- **Jab.** Cues: snap out, snap back · turn the fist over · shoulder up to the chin · rear hand stays home · breathe out on the punch.
  - Faults: short jab (`jab.reach`) · rear hand drops (`jab.rear_hand`) · returns low (`jab.return`) · leans past the lead foot · wind-up.
- **Cross.** Cues: turn the rear foot · hip, then shoulder, then fist · lead hand stays home · out and back on one line · chin behind the shoulder.
  - Faults: arm-only punch (`cross.turn`) · lead hand drops (`cross.lead_hand`) · short cross (`cross.reach`) · flat rear heel · over-leaning.
- **Slip.** Cues: small move, big result · bend the knees, not the waist · eyes on your partner · turn the shoulders · come back ready to punch.
  - Faults: bending at the waist · moving too far · eyes close or look down · head-only slip · staying out.
  - No camera check.

## 5. Milestones
- **M0, content draft.** Claude writes the 5 cards in `docs/plans/boxing-cards-content.md`.
  - Verify: the owner approves the text, every field is within its length limit, and every card has 3-5 cues and 3-5 faults.
- **M1, schema, seed and AI (local only).**
  - Verify: `npm run db:reset && npm run test:db` passes with a new `movement_cards_test.sql`. That test checks:
    - RLS is on, and anon sees no faults while a card is in review;
    - all 5 cards are `in_review` and not samples, with 3-5 cues and 3-5 faults;
    - every fault name appears in `mistakes`;
    - `retrieve_for_ai` returns nothing before approval and returns `coaching` after;
    - `sample_content_test` is updated.
  - Verify: `answer.test` covers `coaching` in the prompt and in the number check.
- **M2, render and review.**
  - Verify: `npm run verify` passes.
  - Verify: the e2e tests show the faults on the review page, approval works with 3 checks on an item with no video, and the published lesson shows the faults and the form check link.
  - **Then ask the owner for the `db push --remote` yes.** After the push, the owner approves the 5 cards.
- **M3, hold mode for stance and guard.**
  - Verify: synthetic tests per check, one just past each threshold and one just inside. A wrong view gives the error. The tip comes from the card when it exists and from the fallback otherwise. The parity test passes.
  - Verify: the owner's calibration clips are right in at least 5 of 6 per check.
- **M4, jab and cross at 30 fps.**
  - Verify: a 0.2 s jab is found at 30 fps and missed at 10 fps.
  - Verify: tests for `jab.return`, `cross.turn` and `cross.lead_hand`.
  - Verify: a 15 s clip finishes in 60 s or less on the owner's phone, and the calibration clips meet the 5 of 6 bar.

## 6. Decisions for the owner
- **D1, the card label:** "Reviewed by FitSphere", because "Coach-verified" is not true unless a coach checked it. Recommended.
- **D2, the gap after `db push`:** the 5 lessons are hidden from the push until approval. A program draft that adds one meanwhile fails. Approve within minutes of the push, and check the production rows read-only first.
- **D3, two homes for faults:** the new table is the future home. Fold the jsonb pairs into it later, with a coach editor.
- **D4, calibration clips:** the owner films 3 good and 3 faulty clips per check. A dev-only `?debug=1` exports only the pose numbers, never the video, as test data. Without the clips, the thresholds are guesses.
- **D5, the aspect fix:** done in PR #111.

## 7. Out of scope
- A coach editor for notes and faults.
- A camera check for the slip.
- Chin, heel and depth checks.
- Video for the cards.
- A live camera mode.
- Other sports.

## 8. How it extends
- **Nothing in the tables is boxing-specific.** `content_notes`, `content_faults` and `check_id` (`<movement>.<check>`) work for any sport.
- **Gym and S&C cards** use the same seed pattern.
- **Existing rules** can take check_ids, such as `squat.depth`, so their tips come from their cards.
