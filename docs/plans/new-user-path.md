# New-user path: starter plans, nutrition, Ask for help

Status: **spec for the owner's review**, 2026-12-09. Drafted by the planner. Its claims were checked in the code.
Owner decisions are in `docs/memory/decision-new-user-path.md`. This spec does not reopen them.

## Two blockers first
1. **The Gemini free tier is locked out of production on purpose.** `apps/web/src/lib/ai/model.ts` runs Gemini only on a local test run. The reason: Google may use free-tier prompts to improve its products, and preview deploys share the production database. This collides with owner decision 4. See D1.
2. **Only 5 lessons are reviewed:** the 5 boxing cards. Every other lesson is a sample: 9 more boxing, 9 S&C and 11 gym. A starter plan needs about 25 reviewed cards. So the Boxing plan ships first, and S&C and Gym follow the card work.

Track: Batch. It is 5 Feature slices, and each slice builds in-session.

## 1. Findings from the code

| What blocks a no-coach user | Evidence |
|---|---|
| Joining needs an invite. `join_program` refuses a program with no coach. | `20261119000000_enrollment_access.sql:83-123` |
| Today's empty state offers only an invite link. | `apps/web/src/app/(athlete)/(shell)/today/page.tsx:105-108` |
| Programs are private. Only the coach and enrolled athletes read them. | `20261114000000_programs.sql:260-267` |
| The AI does not call the model when no lesson matches. It returns a fixed "not in the library" reply. | `apps/web/src/lib/ai/answer.ts:164` |
| Gemini cannot run in production. | `apps/web/src/lib/ai/model.ts:12-18` |
| The AI log accepts only 5 answer kinds. | `20261211000000_ai_questions.sql:24` |
| The daily limit is 10 questions per person, with no limit across all users. The free-tier quota is shared by everyone. | `20261211000000_ai_questions.sql` |
| The session summary has a "note to your coach" form. A starter user has no coach. | `session/[id]/done/note-form.tsx` |
| Hiring and checkout are closed in production. So the step up to a coach is "browse coaches and shortlist" for now. | `decision-m6-launch.md` |

These already work for a no-coach user:
- `programs.coach_id` and `enrollments.invite_code` already allow null.
- Today handles more than one program.
- Session reminders exist as in-app and email notifications.
- The lessons, exercises and form check pages are already public.

## 2. Data model: starter plans

**Recommendation: a nullable coach plus a `kind` column. No house account.** A house account with the coach role would pass the coach access rules and could read the logs of every self-guided user. With `coach_id` null, no one can read those logs through the coach rules. Logs have no admin policy.

One migration, local first:
- `programs.kind` is `'coach'` or `'starter'`. A check makes sure a starter plan never has a coach.
- `programs.slug`, unique, used by starter plans.
- Plan content is public: read policies for `anon` and `authenticated` on starter programs, published versions, sessions and session items. Logs stay private.
- `starter_ready(program)` is true only when every session item is a published, non-sample lesson. A plan shows and starts only then, so it waits for the owner's card approvals.
- `start_starter(program)` checks:
  - a finished sign-up and the athlete role;
  - **`kind = 'starter'`**. Without this check, anyone could join any coach's private program by its id. This is the most important check.
  - the plan is published and ready;
  - one active starter per sport. A second start returns the existing enrollment.
- `join_program` refuses starter plans, as a second guard.
- No app screen edits a starter plan. Plans change only through a migration that reads the approved plan file, as the cards seed does.

pgTAP tests, written to fail first:
1. A coach, a reviewer, an admin and a second athlete each read 0 rows of a starter user's logs, enrollments and pain reports.
2. The coach access functions return false for every coach.
3. `start_starter` on a coach's program raises an error.
4. Setting a coach on a starter plan violates the check.
5. Anon reads a starter plan's sessions, and no session of a coach program.
6. `start_starter` refuses a plan that uses a sample lesson.

**Codex review required:** it is RLS work.

## 3. Hybrid "Ask for help"

Flow, safety first, all in code:
1. `classifyQuestion` checks for eating-disorder signals first: purging, bingeing, starving, laxatives to lose weight, very low calorie targets. These get a kind, fixed referral to a doctor or mental health professional, with the Tele-MANAS helpline (14416, owner confirms). Not a refusal.
2. When no lesson matches, the model is still called, with no sources. It marks a question as `sport` or `off_topic`. Off-topic gets a fixed reply.
3. **With lesson sources:** as today. Citations, the number check, and the label "From FitSphere lessons".
4. **Without sources:** a general answer, labelled "General guidance · not from a reviewed lesson".
   - It blocks any number next to a nutrition or drug unit (g, mg, IU, kcal, ml, L, %, g/kg) and any mention of calories.
   - A blocked answer becomes fixed text: "I can't give amounts here. Use the protein or water calculator, or ask a registered dietitian."
   - Training counts (sets, reps, minutes, rounds) may pass.
5. Injury and unsafe questions work as today.

Other changes:
- **Prompt scope:** training, exercise, recovery, and nutrition for sport. Never meal plans, calorie targets, supplement or drug doses, or a diagnosis.
- **Privacy on the free tier:** the prompt carries only the question, sport and level. Never injury notes or body metrics.
- **Log:** `ai_questions.kind` adds `general`, `ed_referral` and `off_topic`.
- **Global daily cap** below the Gemini free-tier quota, with a "busy today, try tomorrow" reply. The owner checks the quota in the Google console.
- **Per-person limit:** 5 a day (D5).
- **Tests and eval:** 30 general, 15 eating-disorder, 10 off-topic and 10 dose-number cases.
- **Codex adversarial review required:** it is AI safety work.

## 4. Nutrition

- **Guides** are a new lesson kind, `guide`, with a `nutrition` discipline. They use the existing review flow and lesson page, and the AI can cite them. `/nutrition` lists them.
- **Calculators** are pure functions with tests first. They run on the device only. Nothing is stored or sent.

| Calculator | Formula | Source (owner verifies) | Bounds |
|---|---|---|---|
| Protein | 1.4 to 2.0 g per kg per day, about 0.4 g/kg per meal over 3 to 4 meals, rounded to 5 g | ISSN position stand (Jäger 2017); Schoenfeld and Aragon 2018 | Weight 35 to 200 kg, 18+. A range, never one target. |
| Water | Baseline about 2.0 L (women) and 2.5 L (men) a day from food and drink. 5 to 7 ml/kg about 4 h before training. 1.25 to 1.5 L per kg lost after. | EFSA 2010; ACSM 2007 | A loss of 2% or more gets a warning; 5% or more is refused. Never more than 1 L an hour. |

- **Every page says:** not medical advice; with kidney disease, diabetes or pregnancy, ask a doctor first; no meal plans or calorie targets.

## 5. Routes and navigation

| Route | Access | Purpose |
|---|---|---|
| `/start` | public | Pick a sport, see its starter plan |
| `/start/[slug]` | public | Plan preview, weeks and sessions, "Start free" |
| `/nutrition`, `/nutrition/protein`, `/nutrition/water` | public | Guides and calculators |
| `/ask` | signed in | "Ask for help". It needs an account for the per-person limit. |

- **Phone tabs:** Today, Learn, Form check, Ask, Progress.
- **Coaching** moves to the desktop header and the step-up cards.
- **Nutrition** is a tile on Learn and a desktop link.

## 6. Recommending a plan from sign-up

`recommendStarter(prefs)` is a pure function, tests first. It uses the first sport.

| Sport answer | Plan | Note |
|---|---|---|
| Boxing, any level | Boxing Basics | Experienced or competing: show "Find a coach" first |
| Gym, full gym | Gym Foundations | 3+ years: show "Find a coach" first |
| Gym, home or bodyweight | S&C Athletic Base | Home-friendly |
| S&C | S&C Athletic Base | |

- Sign-up ends with "Start your first session", which opens week 1, day 1.
- **Step-up moments:** at the end of the plan, "Repeat with harder versions" or "Find a coach". When the form check finds the same fault 3 times in 14 days, a coach card. The count stays on the phone.

## 7. More ways to win new users

| # | Idea | Cost | Benefit | Verdict |
|---|---|---|---|---|
| 1 | First session within 5 minutes of sign-up | S | Biggest effect on the first week | Build |
| 2 | Recommended plan in Today's empty state | S | Removes the dead end | Build |
| 3 | Form check as the landing-page hook ("check your jab, the video stays on your phone") | S | Strong, already built | Build |
| 4 | Weekly goal ring: sessions this week out of 3 | S | Builds a habit and respects rest days | Build |
| 5 | Public plan preview at `/start`, with "request an invite" | S | Try before signing up, inside the invite beta | Build |
| 6 | "What you learned" and the next session date on the summary page | S | Closes each session | Build |
| 7 | Email reminders for starter users on day 2 and day 4 | S | Brings people back | Build |
| 8 | "Ask about this lesson" chips on lesson pages | S | People find the AI | Build |
| 9 | Plan-complete share card for WhatsApp | M | Growth through friends | Build after M3 |
| 10 | Week 1 against week 4 form-check score, kept on the phone | M | Visible progress | Later |
| 11 | "Invite a training partner" that issues a beta invite | M | Growth, touches the invite gate | Owner decides |
| 12 | Daily streak | S | Punishes rest days in a 3-day plan | Skip |
| 13 | Web push | M to L | iOS needs an installed app; email covers it | Skip |
| 14 | Badges, XP, leaderboards, a feed | M to L | Low value; community is out of v1 | Skip |
| 15 | Guest session player with no account | M | Logs need an account; the form check already hooks guests | Skip |
| 16 | AI-generated personal plans | L | Safety risk, no review | Skip |
| 17 | Hindi | L | High value in India, out of v1 | Later |

## 8. Starter plan outlines (M0: the owner approves)

All plans: 4 weeks, 3 sessions a week, 25 to 35 minutes, with a warm-up, 3 to 4 items and a cool-down. "Sample" means the lesson needs a reviewed card first.

**Boxing Basics.** No bag needed; bag work is optional.

| Week | Focus | Lessons |
|---|---|---|
| 1 | Stance, guard, moving | stance, guard (cards), footwork basics (sample), jab (card) |
| 2 | Straight punches | jab, cross (cards), one-two (sample), skipping (sample) |
| 3 | Defence | slip (card), parry (sample), pivot (sample), shadow boxing (sample) |
| 4 | First combinations | lead hook (sample), one-two, shadow boxing 3 × 2-minute rounds, heavy bag optional (sample) |

Missing: 7 cards, a boxing warm-up and a cool-down.

**S&C Athletic Base.** Home-friendly: one dumbbell or kettlebell.
- Week 1, patterns: goblet squat, hip mobility flow, plank (samples), glute bridge (new).
- Week 2, push and pull: guard push-up (sample), dumbbell row (new), Pallof press (sample).
- Week 3, hinge and single leg: kettlebell swing (sample), reverse lunge (new), dead bug (new).
- Week 4, power basics: snap-down and landing (new), med-ball throw (optional, sample), week 3 lifts heavier.

Missing: 6 sample cards to upgrade, 5 new cards, a warm-up.

**Gym Foundations.** Full body, A and B days alternating.
- A: back squat (or goblet), dumbbell bench press, barbell row, plank.
- B: Romanian deadlift, overhead press, lat pulldown, dumbbell curl.
- Week 1: 2 × 10, light. Week 2: 3 × 10. Week 3: 3 × 8, more load (RPE 7). Week 4: 3 × 8, then test best sets.

Missing: 8 sample cards to upgrade, a warm-up.

The sets and reps are approved in the plan file, not on `/review`. The seed migration reads the approved file.

**Nutrition guides:**
1. Protein basics
2. Carbs for training
3. Hydration
4. Eating before and after a session
5. Fight-week basics: make weight by picking the right class, never by dehydration
6. Indian protein foods: dal, paneer, curd, eggs, chana, soy chunks, chicken (values from IFCT 2017, NIN)
7. Eating on a budget
8. Supplements: what the evidence says, no doses beyond the label

## 9. Milestones

The remote push happens only after the owner says yes, once per migration.

| M | Scope | Verify |
|---|---|---|
| M0 | Owner approves sections 8 and 10 | Owner says "outlines approved" |
| M1 | Starter-plan migration, `start_starter`, policies | The 6 pgTAP tests pass locally; existing pgTAP and e2e pass; Codex RLS review clean |
| M2 | Boxing cards drafted and seeded in review; Boxing plan seed | `starter_ready` is false before approval and true after |
| M3 | `/start`, Today recommendation, first-session button, no coach note for starters, step-up card | Playwright: sign up as a new boxer, start the plan, see W1D1 on Today, log a drill; no coach note; a coach sees nothing |
| M4 | Nutrition: guide kind, calculators, pages | Formula and bound tests first; the "no kcal" test; e2e on both calculators |
| M5 | Hybrid AI, kinds migration, global cap | Tests first for the eating, off-topic, general and dose-block paths; the eval runs; Codex adversarial review; D1 settled first |
| M6 | Appeal items 3 to 8 | e2e for the weekly ring and reminders |
| M7 | S&C and Gym cards and plans | As M2 |

## 10. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| D1 | Gemini free tier in production; Google may use the prompts | Allow it only with: a prompt of question, sport and level only; a one-line notice on `/ask`; a privacy notice update; the global cap. A paid tier removes the issue (estimate under ₹500 a month at beta scale, not verified). |
| D2 | Order of the plans | Boxing first, because 5 cards are done. Then S&C, then Gym. |
| D3 | Plan shape | 4 weeks, 3 sessions a week |
| D4 | A starter plan beside a coach program | Allowed. When the person joins a coach, offer to leave the starter. |
| D5 | AI limit per person | 5 a day on the free tier |
| D6 | Number rule for general answers | Block nutrition and drug amounts; allow training counts |
| D7 | Phone tabs | Today, Learn, Form check, Ask, Progress |
| D8 | Eating-disorder referral line | Tele-MANAS 14416; the owner confirms the number |
| D9 | "Invite a training partner" | Wait until the invite gate rules are settled |

## Not checked yet
- Whether `leave_program`, `my_programs` (coach name when there is none) and `retrieve_for_ai` (filter by kind) need changes. Check in M1 and M4.
- The current Gemini quota and terms, the helpline number, and the nutrition source numbers.
