-- New-user path M7 (docs/plans/new-user-path.md, section 8): the S&C Athletic Base and Gym Foundations starter plans
-- and the 21 lesson cards they need. Text: docs/plans/starter-sc-gym-content.md; plans: docs/plans/starter-sc-gym-plans.json.
-- The owner delegated card approval to Claude on 2026-12-09, so these cards are published here.

create function public.seed_sc_gym_starters()
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  cards jsonb := $cards$[
 {
  "slug": "sc-warm-up",
  "new": {
   "cat": "sc",
   "supports": [
    "core_control"
   ],
   "disc": "mobility",
   "kind": "drill",
   "title": "S&C warm-up",
   "min": 6,
   "type": "mobility"
  },
  "summary": "A 6-minute warm-up before every strength and conditioning session. It raises your heart rate and moves your hips, spine and shoulders through the patterns you will load.",
  "steps": [
   "Setup: a clear space and a mat. No kit needed.",
   "March or jog on the spot for 1 minute.",
   "Do 10 bodyweight squats, slow on the way down.",
   "Do 10 hip hinges: hands on your hips, push them back, then stand tall.",
   "Do 5 inchworms: walk your hands out to a plank and back.",
   "Finish with 10 arm circles each way and 10 glute bridges."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Start easy, build up."
   },
   {
    "kind": "cue",
    "body": "Move through a full, pain-free range."
   },
   {
    "kind": "cue",
    "body": "Breathe steadily."
   },
   {
    "kind": "cue",
    "body": "Finish warm, not tired."
   },
   {
    "kind": "drill",
    "title": "Warm-up flow",
    "body": "do the steps in order without stopping."
   },
   {
    "kind": "easier",
    "body": "march instead of jogging and do half the reps."
   },
   {
    "kind": "harder",
    "body": "add 30 s of jumping jacks between the moves."
   }
  ],
  "faults": [
   {
    "name": "Rushing",
    "looks_like": "Every move is fast and short.",
    "cue": "Slow and full.",
    "fix": "Count 2 seconds down on each squat and hinge.",
    "check_id": null
   },
   {
    "name": "Skipping it",
    "looks_like": "You load a squat or swing from cold.",
    "cue": "Six minutes first.",
    "fix": "Treat the warm-up as part of the session.",
    "check_id": null
   },
   {
    "name": "Going too hard",
    "looks_like": "You are out of breath before the first exercise.",
    "cue": "Warm, not tired.",
    "fix": "Keep a pace where you can still talk.",
    "check_id": null
   }
  ],
  "safety": "move only in a pain-free range. Stop if you feel dizzy or have chest pain, and get medical advice.",
  "dose": [
   {
    "label": "Warm-up",
    "value": "6 min",
    "note": "Before every session."
   }
  ],
  "mistakes": "Rushing. Skipping it. Going too hard."
 },
 {
  "slug": "gym-warm-up",
  "new": {
   "cat": "sc",
   "supports": [
    "core_control"
   ],
   "disc": "mobility",
   "kind": "drill",
   "title": "Gym warm-up",
   "min": 8,
   "type": "mobility"
  },
  "summary": "An 8-minute warm-up before every gym session: light cardio, joint circles, then light sets of your first lift. Warm muscles lift better and are less likely to strain.",
  "steps": [
   "Setup: a bike, rower or space to walk briskly.",
   "Do 3 minutes of easy cardio, getting a little faster.",
   "Do 10 arm circles each way, 10 hip circles each way and 10 bodyweight squats.",
   "Do 10 band pull-aparts or 10 slow push-ups.",
   "Do 2 light sets of your first exercise: 10 reps with an empty bar or very light dumbbells, then 5 reps a little heavier.",
   "Rest a minute, then start your working sets."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Easy cardio first."
   },
   {
    "kind": "cue",
    "body": "Circles before loads."
   },
   {
    "kind": "cue",
    "body": "Ramp the weight up."
   },
   {
    "kind": "cue",
    "body": "Light sets stay light."
   },
   {
    "kind": "drill",
    "title": "Ramp sets",
    "body": "empty bar for 10, then a light load for 5."
   },
   {
    "kind": "easier",
    "body": "walk instead of cycling and use bodyweight only for the ramp sets."
   },
   {
    "kind": "harder",
    "body": "add a third ramp set of 3 reps nearer your working weight."
   }
  ],
  "faults": [
   {
    "name": "Starting with working weight",
    "looks_like": "Your first set is your heaviest.",
    "cue": "Ramp it up.",
    "fix": "Always do two lighter sets before your first working set.",
    "check_id": null
   },
   {
    "name": "Too much cardio",
    "looks_like": "You are tired before you lift.",
    "cue": "Warm, not tired.",
    "fix": "Keep the cardio to 3 easy minutes.",
    "check_id": null
   },
   {
    "name": "Skipping joint circles",
    "looks_like": "You go straight from the bike to the bar.",
    "cue": "Circles first.",
    "fix": "Do the circles while you set up the bar.",
    "check_id": null
   }
  ],
  "safety": "stop if a joint hurts in the warm-up. Pain at warm-up weights is a sign to skip that lift today.",
  "dose": [
   {
    "label": "Warm-up",
    "value": "8 min",
    "note": "Before every session."
   }
  ],
  "mistakes": "Starting with working weight. Too much cardio. Skipping joint circles."
 },
 {
  "slug": "full-body-cool-down",
  "new": {
   "cat": "sc",
   "supports": [
    "core_control"
   ],
   "disc": "mobility",
   "kind": "drill",
   "title": "Full-body cool-down",
   "min": 5,
   "type": "mobility"
  },
  "summary": "A 5-minute cool-down after strength or gym training. It brings your breathing down and gently stretches your hips, legs, chest and back.",
  "steps": [
   "Setup: walk slowly for 1 minute and let your breathing settle.",
   "Hip flexor stretch: kneel on one knee and push the hip gently forward, 20 s each side.",
   "Hamstring stretch: one heel forward on the floor, hinge at the hips, 20 s each side.",
   "Chest stretch: a forearm on a doorframe, turn away gently, 20 s each side.",
   "Child's pose: kneel, sit back on your heels and reach forward, 30 s.",
   "Finish with 5 slow, deep breaths."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Slow down first."
   },
   {
    "kind": "cue",
    "body": "Gentle pull, never pain."
   },
   {
    "kind": "cue",
    "body": "Hold still, do not bounce."
   },
   {
    "kind": "cue",
    "body": "Breathe out into each stretch."
   },
   {
    "kind": "drill",
    "title": "Cool-down flow",
    "body": "do the steps in order."
   },
   {
    "kind": "easier",
    "body": "do the stretches standing, holding a wall."
   },
   {
    "kind": "harder",
    "body": "hold each stretch for 30 s."
   }
  ],
  "faults": [
   {
    "name": "Stopping dead",
    "looks_like": "You finish the last set and sit straight down.",
    "cue": "Walk first.",
    "fix": "Walk for a full minute before any stretch.",
    "check_id": null
   },
   {
    "name": "Bouncing",
    "looks_like": "You bounce to go further into a stretch.",
    "cue": "Hold still.",
    "fix": "Find a gentle pull and hold it for 20 s.",
    "check_id": null
   },
   {
    "name": "Stretching into pain",
    "looks_like": "You push a stretch until it hurts.",
    "cue": "Gentle pull only.",
    "fix": "Ease off until you feel a mild stretch and no pain.",
    "check_id": null
   }
  ],
  "safety": "stretch only to a mild pull. Stop if a stretch causes sharp pain or numbness.",
  "dose": [
   {
    "label": "Cool-down",
    "value": "5 min",
    "note": "After every session."
   }
  ],
  "mistakes": "Stopping dead. Bouncing. Stretching into pain."
 },
 {
  "slug": "goblet-squat",
  "summary": "The goblet squat holds one dumbbell or kettlebell at your chest. The weight in front helps you sit down between your knees with a tall chest. It is the best first squat to learn.",
  "steps": [
   "Setup: hold one dumbbell or kettlebell by the ends, close to your chest.",
   "Stand with your feet a little wider than your hips, toes turned out slightly.",
   "Breathe in and brace your stomach.",
   "Sit down between your knees, keeping your chest tall and your heels down.",
   "Go as low as you can while your back stays flat.",
   "Push the floor away to stand up, and breathe out at the top."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Weight on your chest."
   },
   {
    "kind": "cue",
    "body": "Knees follow the toes."
   },
   {
    "kind": "cue",
    "body": "Heels stay down."
   },
   {
    "kind": "cue",
    "body": "Chest tall all the way."
   },
   {
    "kind": "drill",
    "title": "Box squat",
    "body": "squat to a chair or box, touch it lightly, then stand. 10 reps."
   },
   {
    "kind": "drill",
    "title": "Pause squat",
    "body": "hold the bottom for 2 seconds on each rep."
   },
   {
    "kind": "easier",
    "body": "bodyweight only, to a chair."
   },
   {
    "kind": "harder",
    "body": "a heavier weight, or a 3-second lowering on each rep."
   }
  ],
  "faults": [
   {
    "name": "Knees cave in",
    "looks_like": "The knees fall inward as you stand up.",
    "cue": "Knees out over the toes.",
    "fix": "Squat slowly and push your knees out. Use a lighter weight until they stay in line.",
    "check_id": null
   },
   {
    "name": "Heels lift",
    "looks_like": "Your weight rocks onto your toes at the bottom.",
    "cue": "Heels heavy.",
    "fix": "Squat to a box first, and keep your whole foot on the floor.",
    "check_id": null
   },
   {
    "name": "Chest drops",
    "looks_like": "You fold forward and the weight pulls you down.",
    "cue": "Chest tall.",
    "fix": "Hold the weight higher and closer, and squat only as low as your chest stays up.",
    "check_id": null
   }
  ],
  "safety": "keep your back flat. Stop if your knees or back hurt.",
  "dose": [
   {
    "label": "Goblet squat",
    "value": "3 x 10",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Knees cave in. Heels lift. Chest drops."
 },
 {
  "slug": "hip-mobility-flow",
  "summary": "A short flow that moves your hips through every direction: forward, back, in, out and round. Freer hips help you squat, lunge and turn when you punch.",
  "steps": [
   "Setup: a mat and space to kneel.",
   "90-90 switches: sit with both knees bent at 90 degrees to one side, then rotate them to the other side. 8 each way.",
   "Hip flexor rock: half-kneel and rock the hip gently forward and back. 10 each side.",
   "Deep squat hold: hold a low squat, elbows inside your knees, for 30 s.",
   "Hip circles: on hands and knees, draw big circles with one knee. 5 each way, each side.",
   "Finish standing with 10 leg swings each leg, front to back."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Slow and controlled."
   },
   {
    "kind": "cue",
    "body": "Breathe into tight spots."
   },
   {
    "kind": "cue",
    "body": "Bigger range each rep."
   },
   {
    "kind": "cue",
    "body": "No pain, only stretch."
   },
   {
    "kind": "drill",
    "title": "Flow",
    "body": "the five moves in order, twice."
   },
   {
    "kind": "easier",
    "body": "sit on a cushion for the 90-90 and hold a door frame in the squat."
   },
   {
    "kind": "harder",
    "body": "add a lift of the back knee in the 90-90 position."
   }
  ],
  "faults": [
   {
    "name": "Rushing",
    "looks_like": "The moves are fast and small.",
    "cue": "Slow and big.",
    "fix": "Count 3 seconds for each move.",
    "check_id": null
   },
   {
    "name": "Forcing the range",
    "looks_like": "You push into a pinch at the front of the hip.",
    "cue": "Stretch, not pinch.",
    "fix": "Back off to where you feel a stretch and no pinch.",
    "check_id": null
   },
   {
    "name": "Holding your breath",
    "looks_like": "You stiffen up in each position.",
    "cue": "Breathe out into it.",
    "fix": "Take one long breath out in every position.",
    "check_id": null
   }
  ],
  "safety": "stop if you feel sharp pain in the hip or groin.",
  "dose": [
   {
    "label": "Hip flow",
    "value": "5 min",
    "note": "Rest as needed."
   }
  ],
  "mistakes": "Rushing. Forcing the range. Holding your breath."
 },
 {
  "slug": "plank-variations",
  "summary": "The plank trains your trunk to stay stiff and still, which protects your back when you lift and lets force pass from your legs to your arms when you punch.",
  "steps": [
   "Setup: forearms on the floor, elbows under your shoulders.",
   "Step your feet back so your body is a straight line from head to heels.",
   "Squeeze your glutes and pull your belly button in a little.",
   "Push the floor away with your forearms.",
   "Breathe in short, steady breaths and hold.",
   "Lower your knees to the floor to finish."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Straight line, head to heels."
   },
   {
    "kind": "cue",
    "body": "Squeeze the glutes."
   },
   {
    "kind": "cue",
    "body": "Push the floor away."
   },
   {
    "kind": "cue",
    "body": "Keep breathing."
   },
   {
    "kind": "drill",
    "title": "Short holds",
    "body": "5 holds of 20 s, rest 20 s."
   },
   {
    "kind": "drill",
    "title": "Side plank",
    "body": "20 s each side on your forearm."
   },
   {
    "kind": "easier",
    "body": "a plank from your knees, or hands on a bench."
   },
   {
    "kind": "harder",
    "body": "lift one foot for 5 s at a time."
   }
  ],
  "faults": [
   {
    "name": "Hips sag",
    "looks_like": "The lower back dips toward the floor.",
    "cue": "Glutes tight, hips up.",
    "fix": "Squeeze your glutes hard. Do shorter holds until the line holds.",
    "check_id": null
   },
   {
    "name": "Hips too high",
    "looks_like": "Your body makes an upside-down V.",
    "cue": "Flat like a table.",
    "fix": "Check side-on in a mirror and lower your hips to the line.",
    "check_id": null
   },
   {
    "name": "Holding your breath",
    "looks_like": "You go red and shake fast.",
    "cue": "Small, steady breaths.",
    "fix": "Count your breaths out loud during the hold.",
    "check_id": null
   }
  ],
  "safety": "stop if your lower back hurts. Your back should not sag at any point.",
  "dose": [
   {
    "label": "Plank",
    "value": "3 x 30 s",
    "note": "Rest 30 s between holds."
   }
  ],
  "mistakes": "Hips sag. Hips too high. Holding your breath."
 },
 {
  "slug": "glute-bridge",
  "new": {
   "cat": "sc",
   "supports": [
    "leg_drive"
   ],
   "disc": "strength",
   "kind": "exercise",
   "title": "Glute bridge",
   "min": 6,
   "type": "strength"
  },
  "summary": "The glute bridge lifts your hips from the floor with your glutes. Strong glutes drive your legs when you punch, jump and run, and protect your lower back.",
  "steps": [
   "Setup: lie on your back, knees bent, feet flat and hip-width apart.",
   "Put your arms by your sides, palms down.",
   "Brace your stomach lightly.",
   "Push through your heels and lift your hips until your body is straight from knees to shoulders.",
   "Squeeze your glutes for 1 second at the top.",
   "Lower slowly to the floor."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Push through the heels."
   },
   {
    "kind": "cue",
    "body": "Squeeze at the top."
   },
   {
    "kind": "cue",
    "body": "Ribs down."
   },
   {
    "kind": "cue",
    "body": "Slow on the way down."
   },
   {
    "kind": "drill",
    "title": "Pause bridge",
    "body": "hold the top for 3 seconds. 10 reps."
   },
   {
    "kind": "drill",
    "title": "March bridge",
    "body": "at the top, lift one foot at a time."
   },
   {
    "kind": "easier",
    "body": "smaller lifts, with a shorter pause."
   },
   {
    "kind": "harder",
    "body": "one leg at a time, or a dumbbell on your hips."
   }
  ],
  "faults": [
   {
    "name": "Arching the back",
    "looks_like": "The lower back bends up instead of the hips lifting.",
    "cue": "Ribs down, glutes up.",
    "fix": "Lift only until your body is straight, and squeeze your glutes, not your back.",
    "check_id": null
   },
   {
    "name": "Pushing through the toes",
    "looks_like": "The heels lift and the thighs burn.",
    "cue": "Heels heavy.",
    "fix": "Lift your toes off the floor for a few reps.",
    "check_id": null
   },
   {
    "name": "Knees fall out",
    "looks_like": "The knees drift apart at the top.",
    "cue": "Knees over the feet.",
    "fix": "Hold a rolled towel between your knees.",
    "check_id": null
   }
  ],
  "safety": "stop if your back or hamstrings cramp or hurt.",
  "dose": [
   {
    "label": "Glute bridge",
    "value": "3 x 12",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Arching the back. Pushing through the toes. Knees fall out."
 },
 {
  "slug": "guard-push-up",
  "summary": "A push-up with your elbows tucked close, as in a boxing guard. It builds the chest, shoulders and arms you punch with, and a stiff trunk.",
  "steps": [
   "Setup: hands just wider than your shoulders, body straight from head to heels.",
   "Turn your elbows back to about 45 degrees from your body.",
   "Brace your stomach and squeeze your glutes.",
   "Lower your chest toward the floor in one straight line.",
   "Stop just above the floor.",
   "Push the floor away to straight arms."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Elbows tucked."
   },
   {
    "kind": "cue",
    "body": "One straight line."
   },
   {
    "kind": "cue",
    "body": "Chest leads down."
   },
   {
    "kind": "cue",
    "body": "Push the floor away."
   },
   {
    "kind": "drill",
    "title": "Slow lowering",
    "body": "3 seconds down, then push up. 5 reps."
   },
   {
    "kind": "drill",
    "title": "Incline push-up",
    "body": "hands on a bench, 10 reps."
   },
   {
    "kind": "easier",
    "body": "hands on a bench or a wall."
   },
   {
    "kind": "harder",
    "body": "feet on a step, or a 2-second pause at the bottom."
   }
  ],
  "faults": [
   {
    "name": "Elbows flare",
    "looks_like": "The elbows point straight out to the sides.",
    "cue": "Elbows back.",
    "fix": "Turn your hands slightly out and keep your elbows close.",
    "check_id": null
   },
   {
    "name": "Hips sag",
    "looks_like": "The hips drop and the back arches.",
    "cue": "Glutes tight.",
    "fix": "Do push-ups with hands on a bench until your body stays straight.",
    "check_id": null
   },
   {
    "name": "Half reps",
    "looks_like": "You only go a little way down.",
    "cue": "Chest to a fist's height.",
    "fix": "Put a fist under your chest and lower to it on every rep.",
    "check_id": null
   }
  ],
  "safety": "stop if your shoulders or wrists hurt. Use fists or push-up handles if your wrists are sore.",
  "dose": [
   {
    "label": "Guard push-up",
    "value": "3 x 8",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Elbows flare. Hips sag. Half reps."
 },
 {
  "slug": "dumbbell-row",
  "new": {
   "cat": "sc",
   "supports": [
    "guard_endurance"
   ],
   "disc": "strength",
   "kind": "exercise",
   "title": "Dumbbell row",
   "min": 6,
   "type": "strength"
  },
  "summary": "The one-arm dumbbell row trains your upper back and the muscles that pull your arm back after a punch. It balances all the pushing you do.",
  "steps": [
   "Setup: one hand and one knee on a bench, the other foot on the floor.",
   "Hold a dumbbell in the free hand, arm straight down.",
   "Keep your back flat and your neck long.",
   "Pull the dumbbell up to your hip, elbow close to your body.",
   "Squeeze your shoulder blade back at the top.",
   "Lower slowly to a straight arm."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Elbow to the hip."
   },
   {
    "kind": "cue",
    "body": "Flat back."
   },
   {
    "kind": "cue",
    "body": "Squeeze the shoulder blade."
   },
   {
    "kind": "cue",
    "body": "Slow on the way down."
   },
   {
    "kind": "drill",
    "title": "Pause row",
    "body": "hold the top for 2 seconds. 8 reps each side."
   },
   {
    "kind": "easier",
    "body": "a lighter dumbbell, or a resistance band."
   },
   {
    "kind": "harder",
    "body": "a 3-second lowering on each rep."
   }
  ],
  "faults": [
   {
    "name": "Twisting",
    "looks_like": "The chest turns up as you pull.",
    "cue": "Shoulders square to the floor.",
    "fix": "Use a lighter weight and keep both shoulders level.",
    "check_id": null
   },
   {
    "name": "Pulling to the chest",
    "looks_like": "The elbow flares out and the weight comes to the chest.",
    "cue": "Elbow to the hip.",
    "fix": "Think of starting a lawnmower: pull back, not up.",
    "check_id": null
   },
   {
    "name": "Rounding the back",
    "looks_like": "The back curves like a hump.",
    "cue": "Flat back.",
    "fix": "Check side-on in a mirror and lift your chest a little.",
    "check_id": null
   }
  ],
  "safety": "stop if your lower back hurts. Keep the weight under control at all times.",
  "dose": [
   {
    "label": "Dumbbell row",
    "value": "3 x 10 each side",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Twisting. Pulling to the chest. Rounding the back."
 },
 {
  "slug": "pallof-press",
  "summary": "The Pallof press trains your trunk to resist twisting. A band pulls you sideways and you press straight out without turning. It builds the stiff middle that turns hip power into punch power.",
  "steps": [
   "Setup: tie a band at chest height and stand side-on to it.",
   "Hold the band at your chest with both hands, and step away until it pulls.",
   "Stand tall, feet hip-width apart, knees soft.",
   "Brace your stomach.",
   "Press your hands straight out in front of your chest, without turning.",
   "Hold for 2 seconds, then bring them back to your chest."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Do not let it turn you."
   },
   {
    "kind": "cue",
    "body": "Press straight out."
   },
   {
    "kind": "cue",
    "body": "Ribs down, stand tall."
   },
   {
    "kind": "cue",
    "body": "Breathe out as you press."
   },
   {
    "kind": "drill",
    "title": "Press and hold",
    "body": "hold the press out for 10 s, 3 times each side."
   },
   {
    "kind": "easier",
    "body": "a lighter band, or stand closer to the anchor."
   },
   {
    "kind": "harder",
    "body": "half-kneel, or a heavier band."
   }
  ],
  "faults": [
   {
    "name": "Rotating",
    "looks_like": "The hands drift toward the band.",
    "cue": "Hands stay in the middle.",
    "fix": "Step closer to the anchor so the band pulls less.",
    "check_id": null
   },
   {
    "name": "Leaning away",
    "looks_like": "You lean sideways against the pull.",
    "cue": "Stand tall.",
    "fix": "Stand with your feet a little wider and your weight even.",
    "check_id": null
   },
   {
    "name": "Arching",
    "looks_like": "The ribs flare and the back arches.",
    "cue": "Ribs down.",
    "fix": "Squeeze your glutes as you press.",
    "check_id": null
   }
  ],
  "safety": "check the band and the anchor before each set. Stop if your back hurts.",
  "dose": [
   {
    "label": "Pallof press",
    "value": "3 x 10 each side",
    "note": "Rest 45 s between sets."
   }
  ],
  "mistakes": "Rotating. Leaning away. Arching."
 },
 {
  "slug": "kettlebell-swing",
  "summary": "The kettlebell swing is a fast hip hinge. Your hips snap forward and the bell floats up to chest height. It builds the hip power behind punches, jumps and sprints.",
  "steps": [
   "Setup: the bell on the floor a foot in front of you, feet shoulder-width apart.",
   "Hinge at the hips with a flat back and grip the handle with both hands.",
   "Hike the bell back between your legs.",
   "Snap your hips forward and stand tall, squeezing your glutes.",
   "Let the bell float up to chest height with straight arms.",
   "Let it fall, and hinge again as it passes between your legs."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Hinge, do not squat."
   },
   {
    "kind": "cue",
    "body": "Snap the hips."
   },
   {
    "kind": "cue",
    "body": "Arms are ropes."
   },
   {
    "kind": "cue",
    "body": "Stand tall at the top."
   },
   {
    "kind": "drill",
    "title": "Hip hinge with a stick",
    "body": "stick on your back, touching head, upper back and tailbone. 10 hinges."
   },
   {
    "kind": "drill",
    "title": "Deadstop swing",
    "body": "one swing, park the bell, reset. 10 reps."
   },
   {
    "kind": "easier",
    "body": "a lighter bell, or a dumbbell held by one end."
   },
   {
    "kind": "harder",
    "body": "a heavier bell, or more swings per set."
   }
  ],
  "faults": [
   {
    "name": "Squatting the swing",
    "looks_like": "The knees bend a lot and the hips stay low.",
    "cue": "Hips back, shins upright.",
    "fix": "Practise the hip hinge with a stick on your back first.",
    "check_id": null
   },
   {
    "name": "Lifting with the arms",
    "looks_like": "The arms raise the bell like a front raise.",
    "cue": "Hips drive it, arms just hold.",
    "fix": "Use a lighter bell and focus on a hard hip snap.",
    "check_id": null
   },
   {
    "name": "Leaning back at the top",
    "looks_like": "You lean back past standing.",
    "cue": "Stand tall, like a plank.",
    "fix": "Squeeze your glutes and stop at a straight line.",
    "check_id": null
   }
  ],
  "safety": "keep a flat back. Clear the space in front and behind you. Stop if your lower back hurts.",
  "dose": [
   {
    "label": "Kettlebell swing",
    "value": "4 x 12",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Squatting the swing. Lifting with the arms. Leaning back at the top."
 },
 {
  "slug": "reverse-lunge",
  "new": {
   "cat": "sc",
   "supports": [
    "leg_drive"
   ],
   "disc": "strength",
   "kind": "exercise",
   "title": "Reverse lunge",
   "min": 6,
   "type": "strength"
  },
  "summary": "The reverse lunge steps one leg back and lowers until both knees bend. It builds strong, balanced legs one side at a time, and is kinder to the knees than a forward lunge.",
  "steps": [
   "Setup: stand tall with your feet hip-width apart, hands on your hips or holding light dumbbells.",
   "Step one foot back about two feet.",
   "Lower your back knee toward the floor, keeping your chest tall.",
   "Stop just above the floor, with your front knee over your front foot.",
   "Push through the front heel to stand back up.",
   "Switch legs, or finish all reps on one side."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Step back, sink down."
   },
   {
    "kind": "cue",
    "body": "Front heel heavy."
   },
   {
    "kind": "cue",
    "body": "Chest tall."
   },
   {
    "kind": "cue",
    "body": "Front knee over the foot."
   },
   {
    "kind": "drill",
    "title": "Split squat",
    "body": "stay in the split stance and just go down and up. 8 each side."
   },
   {
    "kind": "easier",
    "body": "hold a wall or chair for balance, and do smaller lunges."
   },
   {
    "kind": "harder",
    "body": "hold dumbbells, or pause 2 seconds at the bottom."
   }
  ],
  "faults": [
   {
    "name": "Front knee caves in",
    "looks_like": "The front knee falls inward.",
    "cue": "Knee over the middle toe.",
    "fix": "Go slower and push the knee out. Use no weight until it stays in line.",
    "check_id": null
   },
   {
    "name": "Wobbling",
    "looks_like": "You lose balance as you step back.",
    "cue": "Feet on two tracks.",
    "fix": "Step back on a line about hip-width from the front foot, not behind it.",
    "check_id": null
   },
   {
    "name": "Leaning forward",
    "looks_like": "The chest folds over the front leg.",
    "cue": "Chest tall.",
    "fix": "Hold a light weight at your chest to stay upright.",
    "check_id": null
   }
  ],
  "safety": "stop if your knee hurts. Use a mat under the back knee.",
  "dose": [
   {
    "label": "Reverse lunge",
    "value": "3 x 8 each side",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Front knee caves in. Wobbling. Leaning forward."
 },
 {
  "slug": "dead-bug",
  "new": {
   "cat": "sc",
   "supports": [
    "core_control"
   ],
   "disc": "core",
   "kind": "exercise",
   "title": "Dead bug",
   "min": 5,
   "type": "strength"
  },
  "summary": "The dead bug trains your trunk to stay still while your arms and legs move. It teaches control without loading the back.",
  "steps": [
   "Setup: lie on your back, arms straight up, knees bent at 90 degrees above your hips.",
   "Press your lower back gently into the floor.",
   "Breathe out and slowly lower one arm behind your head and the opposite leg toward the floor.",
   "Stop before your lower back lifts.",
   "Bring them back to the start.",
   "Repeat with the other arm and leg."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Back flat on the floor."
   },
   {
    "kind": "cue",
    "body": "Opposite arm and leg."
   },
   {
    "kind": "cue",
    "body": "Slow and controlled."
   },
   {
    "kind": "cue",
    "body": "Breathe out as you reach."
   },
   {
    "kind": "drill",
    "title": "Heel taps",
    "body": "keep your arms still, and tap one heel at a time to the floor."
   },
   {
    "kind": "easier",
    "body": "move only the legs, or only the arms."
   },
   {
    "kind": "harder",
    "body": "hold a light weight in your hands, or straighten the leg more."
   }
  ],
  "faults": [
   {
    "name": "Back arches",
    "looks_like": "The lower back lifts off the floor.",
    "cue": "Back stays flat.",
    "fix": "Reach less far. Put a hand under your back to feel it.",
    "check_id": null
   },
   {
    "name": "Rushing",
    "looks_like": "The arms and legs swing fast.",
    "cue": "Slow reach, slow return.",
    "fix": "Take 3 seconds to lower and 3 to return.",
    "check_id": null
   },
   {
    "name": "Same side moves",
    "looks_like": "The same arm and leg move together.",
    "cue": "Opposite pairs.",
    "fix": "Say the pair out loud: right arm, left leg.",
    "check_id": null
   }
  ],
  "safety": "stop if your lower back hurts.",
  "dose": [
   {
    "label": "Dead bug",
    "value": "3 x 8 each side",
    "note": "Rest 45 s between sets."
   }
  ],
  "mistakes": "Back arches. Rushing. Same side moves."
 },
 {
  "slug": "snap-down",
  "new": {
   "cat": "sc",
   "supports": [
    "leg_drive"
   ],
   "disc": "power",
   "kind": "exercise",
   "title": "Snap-down and landing",
   "min": 5,
   "type": "power"
  },
  "summary": "The snap-down teaches you to land well: you rise onto your toes, then snap down fast into a strong half squat and stick it. Good landings come before jumps and make every fast move safer.",
  "steps": [
   "Setup: stand tall with your arms overhead, rising onto your toes.",
   "Snap your arms down and drop your hips fast.",
   "Land in a quarter to half squat, feet flat, hip-width apart.",
   "Stick the landing and hold for 2 seconds.",
   "Keep your knees over your toes and your chest up.",
   "Stand up and reset before the next rep."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Fast down, then freeze."
   },
   {
    "kind": "cue",
    "body": "Land quiet."
   },
   {
    "kind": "cue",
    "body": "Knees over the toes."
   },
   {
    "kind": "cue",
    "body": "Chest up."
   },
   {
    "kind": "drill",
    "title": "Snap and stick",
    "body": "5 reps, 2-second hold each."
   },
   {
    "kind": "easier",
    "body": "do it slowly, as a fast squat to a stop."
   },
   {
    "kind": "harder",
    "body": "a small jump up, then land and stick it."
   }
  ],
  "faults": [
   {
    "name": "Knees cave in",
    "looks_like": "The knees fall inward as you land.",
    "cue": "Knees out.",
    "fix": "Slow the snap down until your knees stay in line.",
    "check_id": null
   },
   {
    "name": "Loud landing",
    "looks_like": "You land with a thud on your heels.",
    "cue": "Land quiet, whole foot.",
    "fix": "Aim for no sound at all.",
    "check_id": null
   },
   {
    "name": "Too deep",
    "looks_like": "You sink into a full squat and lose position.",
    "cue": "Stop at a half squat.",
    "fix": "Snap to a chair height and freeze.",
    "check_id": null
   }
  ],
  "safety": "land on a non-slip, even floor. Stop if your knees or ankles hurt.",
  "dose": [
   {
    "label": "Snap-down",
    "value": "3 x 5",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Knees cave in. Loud landing. Too deep."
 },
 {
  "slug": "back-squat",
  "summary": "The back squat holds a barbell across your upper back. It is a main lift for strong legs and hips. Learn it light, with a coach or a mirror, before you add weight.",
  "steps": [
   "Setup: the bar on a rack at mid-chest height. Step under it and rest it on your upper back, not your neck.",
   "Grip the bar just outside your shoulders and pull your elbows down.",
   "Stand up to lift it off and take two small steps back.",
   "Feet a little wider than your hips, toes slightly out. Breathe in and brace.",
   "Sit down between your knees with a tall chest, as low as your back stays flat.",
   "Drive up through your whole foot and breathe out at the top."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Bar on the back, not the neck."
   },
   {
    "kind": "cue",
    "body": "Brace before every rep."
   },
   {
    "kind": "cue",
    "body": "Knees follow the toes."
   },
   {
    "kind": "cue",
    "body": "Whole foot on the floor."
   },
   {
    "kind": "drill",
    "title": "Goblet squat first",
    "body": "2 sets of 8 before your back squats."
   },
   {
    "kind": "drill",
    "title": "Box squat",
    "body": "squat to a box at a depth where your back stays flat."
   },
   {
    "kind": "easier",
    "body": "the goblet squat, or an empty bar."
   },
   {
    "kind": "harder",
    "body": "add 2.5 kg a week while every rep looks the same."
   }
  ],
  "faults": [
   {
    "name": "Knees cave in",
    "looks_like": "The knees fall inward on the way up.",
    "cue": "Knees out.",
    "fix": "Lower the weight and push your knees out over your toes.",
    "check_id": null
   },
   {
    "name": "Hips rise first",
    "looks_like": "The hips shoot up and the chest drops.",
    "cue": "Chest and hips rise together.",
    "fix": "Pause at the bottom for 1 second, then drive up with your chest.",
    "check_id": null
   },
   {
    "name": "Back rounds at the bottom",
    "looks_like": "The lower back tucks under in the deepest part.",
    "cue": "Stop where the back stays flat.",
    "fix": "Squat only as deep as you stay flat; use a box to set the depth.",
    "check_id": null
   }
  ],
  "safety": "use the rack's safety bars set just below your lowest point. Never squat heavy alone without them. Stop if your back or knees hurt.",
  "dose": [
   {
    "label": "Back squat",
    "value": "3 x 8",
    "note": "Rest 2 min between sets."
   }
  ],
  "mistakes": "Knees cave in. Hips rise first. Back rounds at the bottom."
 },
 {
  "slug": "dumbbell-bench-press",
  "summary": "The dumbbell bench press builds the chest, shoulders and triceps. Dumbbells let each arm work on its own and are easier on the shoulders than a barbell for beginners.",
  "steps": [
   "Setup: sit on the end of a flat bench with a dumbbell on each thigh.",
   "Lie back and bring the dumbbells to the sides of your chest.",
   "Feet flat on the floor, shoulder blades pulled back and down.",
   "Press the dumbbells up until your arms are straight above your chest.",
   "Lower them slowly to the sides of your chest, elbows at about 45 degrees.",
   "To finish, bring them to your chest and sit up with them on your thighs."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Shoulder blades back and down."
   },
   {
    "kind": "cue",
    "body": "Elbows at 45 degrees."
   },
   {
    "kind": "cue",
    "body": "Slow down, strong up."
   },
   {
    "kind": "cue",
    "body": "Feet planted."
   },
   {
    "kind": "drill",
    "title": "Pause press",
    "body": "pause 1 second at the bottom of each rep."
   },
   {
    "kind": "easier",
    "body": "lighter dumbbells, or push-ups."
   },
   {
    "kind": "harder",
    "body": "heavier dumbbells, or a 3-second lowering."
   }
  ],
  "faults": [
   {
    "name": "Elbows flare",
    "looks_like": "The elbows point straight out to the sides.",
    "cue": "Elbows tucked a little.",
    "fix": "Lower the dumbbells toward your lower chest, not your neck.",
    "check_id": null
   },
   {
    "name": "Bouncing",
    "looks_like": "The weights drop fast and bounce up.",
    "cue": "Slow down, 2 seconds.",
    "fix": "Count 2 seconds on every lowering.",
    "check_id": null
   },
   {
    "name": "Shoulders shrug up",
    "looks_like": "The shoulders lift off the bench toward your ears.",
    "cue": "Shoulders down.",
    "fix": "Pull your shoulder blades together before the first rep.",
    "check_id": null
   }
  ],
  "safety": "choose a weight you can control for every rep. Stop if your shoulders hurt.",
  "dose": [
   {
    "label": "Dumbbell bench press",
    "value": "3 x 10",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Elbows flare. Bouncing. Shoulders shrug up."
 },
 {
  "slug": "barbell-row",
  "summary": "The barbell row pulls a bar to your stomach while you hold a hinged position. It builds a strong upper back and the trunk control to hold your posture under load.",
  "steps": [
   "Setup: stand with your feet hip-width apart, the bar over your midfoot.",
   "Hinge at the hips with a flat back until your chest is about 45 degrees to the floor.",
   "Grip the bar just outside your knees, arms straight.",
   "Brace your stomach.",
   "Pull the bar to your lower ribs, elbows close to your body.",
   "Lower it slowly to straight arms, keeping the hinge."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Flat back, hinge held."
   },
   {
    "kind": "cue",
    "body": "Pull to the lower ribs."
   },
   {
    "kind": "cue",
    "body": "Squeeze the shoulder blades."
   },
   {
    "kind": "cue",
    "body": "No jerking."
   },
   {
    "kind": "drill",
    "title": "Chest-supported row",
    "body": "lie face down on an incline bench and row dumbbells."
   },
   {
    "kind": "easier",
    "body": "the dumbbell row with one hand on a bench."
   },
   {
    "kind": "harder",
    "body": "a 2-second squeeze at the top."
   }
  ],
  "faults": [
   {
    "name": "Standing up",
    "looks_like": "The torso rises as you pull, turning it into a shrug.",
    "cue": "Chest stays down.",
    "fix": "Use a lighter bar and hold the hinge angle for every rep.",
    "check_id": null
   },
   {
    "name": "Jerking",
    "looks_like": "The hips swing to get the bar up.",
    "cue": "Smooth pull.",
    "fix": "Count 1 second up, 2 seconds down.",
    "check_id": null
   },
   {
    "name": "Rounded back",
    "looks_like": "The back curves while you hold the hinge.",
    "cue": "Flat back.",
    "fix": "Hinge less deep, and brace before each rep.",
    "check_id": null
   }
  ],
  "safety": "stop if your lower back hurts. Lower the bar to the floor between sets.",
  "dose": [
   {
    "label": "Barbell row",
    "value": "3 x 10",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Standing up. Jerking. Rounded back."
 },
 {
  "slug": "romanian-deadlift",
  "summary": "The Romanian deadlift lowers a bar down your thighs with a hip hinge and soft knees. It builds the hamstrings and glutes, and teaches you to bend with a flat back.",
  "steps": [
   "Setup: stand tall holding a bar or dumbbells in front of your thighs.",
   "Unlock your knees a little and keep them there.",
   "Push your hips back, sliding the bar down your thighs.",
   "Keep your back flat and the bar close to your legs.",
   "Stop when you feel a stretch in your hamstrings, usually just below the knees.",
   "Drive your hips forward to stand tall, squeezing your glutes."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Hips back, not down."
   },
   {
    "kind": "cue",
    "body": "Bar close to the legs."
   },
   {
    "kind": "cue",
    "body": "Flat back."
   },
   {
    "kind": "cue",
    "body": "Squeeze to stand."
   },
   {
    "kind": "drill",
    "title": "Wall hinge",
    "body": "stand a foot from a wall and push your hips back to touch it."
   },
   {
    "kind": "easier",
    "body": "dumbbells, or a lighter bar, through a shorter range."
   },
   {
    "kind": "harder",
    "body": "a 3-second lowering, or one leg at a time with a dumbbell."
   }
  ],
  "faults": [
   {
    "name": "Squatting it",
    "looks_like": "The knees bend a lot and the hips drop.",
    "cue": "Soft knees, hips back.",
    "fix": "Touch a wall behind you with your hips on each rep.",
    "check_id": null
   },
   {
    "name": "Back rounds",
    "looks_like": "The back curves to reach lower.",
    "cue": "Stop at the stretch.",
    "fix": "Lower only until you feel your hamstrings, not to the floor.",
    "check_id": null
   },
   {
    "name": "Bar drifts away",
    "looks_like": "The bar moves out in front of your legs.",
    "cue": "Shave your legs with the bar.",
    "fix": "Keep your lats tight, as if squeezing oranges in your armpits.",
    "check_id": null
   }
  ],
  "safety": "keep a flat back. Stop if your lower back hurts.",
  "dose": [
   {
    "label": "Romanian deadlift",
    "value": "3 x 10",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Squatting it. Back rounds. Bar drifts away."
 },
 {
  "slug": "overhead-press",
  "summary": "The overhead press pushes a bar from your shoulders to straight above your head while you stand. It builds strong shoulders and a trunk that stays stiff under load.",
  "steps": [
   "Setup: the bar on a rack at chest height. Grip it just outside your shoulders.",
   "Lift it off and hold it on the front of your shoulders, elbows slightly in front of the bar.",
   "Feet hip-width apart. Squeeze your glutes and brace.",
   "Press the bar straight up, moving your head back a little to let it pass.",
   "Finish with the bar over the middle of your feet and your head through.",
   "Lower it under control to your shoulders."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Glutes tight, ribs down."
   },
   {
    "kind": "cue",
    "body": "Bar path straight up."
   },
   {
    "kind": "cue",
    "body": "Head through at the top."
   },
   {
    "kind": "cue",
    "body": "Slow down to the shoulders."
   },
   {
    "kind": "drill",
    "title": "Dumbbell press",
    "body": "seated, back supported, 2 sets of 10."
   },
   {
    "kind": "easier",
    "body": "seated dumbbell press with back support."
   },
   {
    "kind": "harder",
    "body": "add 1 kg a week while every rep stays strict."
   }
  ],
  "faults": [
   {
    "name": "Leaning back",
    "looks_like": "The lower back arches to push the bar.",
    "cue": "Ribs down, glutes tight.",
    "fix": "Use a lighter bar and squeeze your glutes hard on every rep.",
    "check_id": null
   },
   {
    "name": "Bar drifts forward",
    "looks_like": "The bar finishes in front of your face.",
    "cue": "Bar over the midfoot.",
    "fix": "Move your head back, then forward under the bar once it passes.",
    "check_id": null
   },
   {
    "name": "Pressing with the legs",
    "looks_like": "The knees dip and drive the bar up.",
    "cue": "Legs straight.",
    "fix": "Lock your knees for strict presses.",
    "check_id": null
   }
  ],
  "safety": "stop if your shoulders or lower back hurt. Clear space above you.",
  "dose": [
   {
    "label": "Overhead press",
    "value": "3 x 8",
    "note": "Rest 2 min between sets."
   }
  ],
  "mistakes": "Leaning back. Bar drifts forward. Pressing with the legs."
 },
 {
  "slug": "lat-pulldown",
  "summary": "The lat pulldown pulls a bar from above down to your upper chest. It builds the wide back muscles that also help you pull your arm back after a punch, and leads to pull-ups.",
  "steps": [
   "Setup: sit with your thighs under the pads, feet flat.",
   "Grip the bar a little wider than your shoulders.",
   "Lean back slightly and lift your chest.",
   "Pull your shoulder blades down, then pull the bar to your upper chest.",
   "Keep your elbows pointing down, not back.",
   "Let the bar rise slowly until your arms are straight."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Shoulders down first."
   },
   {
    "kind": "cue",
    "body": "Chest to the bar."
   },
   {
    "kind": "cue",
    "body": "Elbows down."
   },
   {
    "kind": "cue",
    "body": "Slow on the way up."
   },
   {
    "kind": "drill",
    "title": "Scap pulldown",
    "body": "straight arms, pull only your shoulder blades down. 10 reps."
   },
   {
    "kind": "easier",
    "body": "a lighter weight, or a band pulldown."
   },
   {
    "kind": "harder",
    "body": "a 2-second squeeze at the bottom, then try assisted pull-ups."
   }
  ],
  "faults": [
   {
    "name": "Leaning far back",
    "looks_like": "You fall back and row the bar.",
    "cue": "Small lean only.",
    "fix": "Use a lighter weight and stay nearly upright.",
    "check_id": null
   },
   {
    "name": "Pulling behind the neck",
    "looks_like": "The bar comes down behind your head.",
    "cue": "Bar to the chest.",
    "fix": "Always pull to the front, to your collarbone.",
    "check_id": null
   },
   {
    "name": "Arms only",
    "looks_like": "The shoulders stay shrugged and the arms do the work.",
    "cue": "Shoulders down first.",
    "fix": "Start each rep by pulling your shoulders down, then bend your arms.",
    "check_id": null
   }
  ],
  "safety": "keep the bar in front. Let it rise under control, never snap up.",
  "dose": [
   {
    "label": "Lat pulldown",
    "value": "3 x 10",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Leaning far back. Pulling behind the neck. Arms only."
 },
 {
  "slug": "dumbbell-curl",
  "summary": "The dumbbell curl builds the biceps. Keep your elbows still and lift with control: no swinging.",
  "steps": [
   "Setup: stand tall with a dumbbell in each hand, arms straight, palms forward.",
   "Pin your elbows by your sides.",
   "Curl the dumbbells up toward your shoulders.",
   "Squeeze at the top for 1 second.",
   "Lower them slowly to straight arms.",
   "Keep your body still throughout."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Elbows pinned."
   },
   {
    "kind": "cue",
    "body": "No swinging."
   },
   {
    "kind": "cue",
    "body": "Squeeze at the top."
   },
   {
    "kind": "cue",
    "body": "Slow down."
   },
   {
    "kind": "drill",
    "title": "Wall curl",
    "body": "stand with your back and elbows on a wall and curl."
   },
   {
    "kind": "easier",
    "body": "lighter dumbbells, one arm at a time."
   },
   {
    "kind": "harder",
    "body": "a 3-second lowering."
   }
  ],
  "faults": [
   {
    "name": "Swinging",
    "looks_like": "The hips and back rock to lift the weight.",
    "cue": "Body still.",
    "fix": "Use lighter dumbbells, or stand with your back on a wall.",
    "check_id": null
   },
   {
    "name": "Elbows drift forward",
    "looks_like": "The elbows move forward as you curl.",
    "cue": "Elbows by your sides.",
    "fix": "Imagine your elbows are pinned to your ribs.",
    "check_id": null
   },
   {
    "name": "Dropping the weight",
    "looks_like": "The dumbbells fall fast on the way down.",
    "cue": "2 seconds down.",
    "fix": "Count 2 seconds on every lowering.",
    "check_id": null
   }
  ],
  "safety": "stop if your elbows or wrists hurt.",
  "dose": [
   {
    "label": "Dumbbell curl",
    "value": "2 x 12",
    "note": "Rest 60 s between sets."
   }
  ],
  "mistakes": "Swinging. Elbows drift forward. Dropping the weight."
 }
]$cards$;
  plans jsonb := $plan$[
 {
  "slug": "sc-athletic-base",
  "category": "sc",
  "title": "S&C Athletic Base",
  "weeks": 4,
  "summary": "Four weeks of strength and conditioning basics, 3 sessions a week, about 30 minutes each. Squat, hinge, push, pull and land well, with one dumbbell or kettlebell at home.",
  "sessions": [
   {
    "week": 1,
    "day": 1,
    "title": "Squat and bridge",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 1,
    "day": 3,
    "title": "Hips and trunk",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "hip-mobility-flow",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 1,
    "day": 5,
    "title": "Patterns",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 1,
    "title": "Push and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "guard-push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 3,
    "title": "Legs and trunk",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      }
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 5,
    "title": "Upper body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "guard-push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 1,
    "title": "Hinge",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "kettlebell-swing",
      "type": "sets",
      "prescription": {
       "sets": 4,
       "reps": 12
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 3,
    "title": "Single leg",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "hip-mobility-flow",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      }
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 5,
    "title": "Hinge and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "kettlebell-swing",
      "type": "sets",
      "prescription": {
       "sets": 4,
       "reps": 12
      }
     },
     {
      "item": "guard-push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 1,
    "title": "Land and swing",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "snap-down",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      }
     },
     {
      "item": "kettlebell-swing",
      "type": "sets",
      "prescription": {
       "sets": 4,
       "reps": 12
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 3,
    "title": "Strength",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "guard-push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 5,
    "title": "Put it together",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      }
     },
     {
      "item": "snap-down",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      }
     },
     {
      "item": "kettlebell-swing",
      "type": "sets",
      "prescription": {
       "sets": 4,
       "reps": 12
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   }
  ]
 },
 {
  "slug": "gym-foundations",
  "category": "gym",
  "title": "Gym Foundations",
  "weeks": 4,
  "summary": "Four weeks to learn the main gym lifts, 3 full-body sessions a week, A and B days in turn. Start light, add sets, then add load. About 35 minutes each.",
  "sessions": [
   {
    "week": 1,
    "day": 1,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 1,
    "day": 3,
    "title": "Day B",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 1,
    "day": 5,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 1,
    "title": "Day B",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 3,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 2,
    "day": 5,
    "title": "Day B",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 1,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 3,
    "title": "Day B",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 3,
    "day": 5,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 1,
    "title": "Day B",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 3,
    "title": "Day A",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "barbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 3,
       "work_s": 30,
       "rest_s": 30
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   },
   {
    "week": 4,
    "day": 5,
    "title": "Day B · test your best sets",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      }
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      }
     }
    ]
   }
  ]
 }
]$plan$;
  plan jsonb;
  r jsonb;
  s jsonb;
  item uuid;
  prog uuid;
  ver uuid;
  sess uuid;
begin
  for r in select value from jsonb_array_elements(cards) loop
    item := null;
    -- A sample of the same slug is replaced. A slug that is real work (no longer a sample) is never overwritten.
    update public.content_items set
      summary = r->>'summary', mistakes = r->>'mistakes', safety = r->>'safety', dose = r->'dose',
      is_sample = false, status = 'published', published_at = now(), author_id = null, reviewed_by = null, review_note = null
    where slug = r->>'slug' and is_sample
    returning id into item;
    if item is null and r ? 'new' and not exists (select 1 from public.content_items where slug = r->>'slug') then
      insert into public.content_items (discipline_id, kind, slug, title, summary, level, duration_min, drill_type, supports, mistakes, safety, dose, is_sample, status, published_at)
      values ((select id from public.disciplines where category_id = r->'new'->>'cat' and slug = r->'new'->>'disc'),
        (r->'new'->>'kind')::public.content_kind, r->>'slug', r->'new'->>'title', r->>'summary', 'beginner', (r->'new'->>'min')::smallint,
        r->'new'->>'type', array(select jsonb_array_elements_text(r->'new'->'supports')), r->>'mistakes', r->>'safety', r->'dose', false, 'published', now())
      returning id into item;
    end if;
    if item is null then
      raise notice 'card % skipped: it is no longer a sample', r->>'slug';
      continue;
    end if;
    delete from public.content_steps where item_id = item;
    delete from public.content_notes where item_id = item;
    delete from public.content_faults where item_id = item;
    insert into public.content_steps (item_id, position, body)
      select item, x.n, x.body from jsonb_array_elements_text(r->'steps') with ordinality x(body, n);
    insert into public.content_notes (item_id, kind, position, title, body)
      select item, (n.v->>'kind')::public.content_note_kind, row_number() over (partition by n.v->>'kind' order by n.i), n.v->>'title', n.v->>'body'
      from jsonb_array_elements(r->'notes') with ordinality n(v, i);
    insert into public.content_faults (item_id, position, name, looks_like, cue, fix, check_id)
      select item, f.i, f.v->>'name', f.v->>'looks_like', f.v->>'cue', f.v->>'fix', f.v->>'check_id'
      from jsonb_array_elements(r->'faults') with ordinality f(v, i);
  end loop;

  -- Each plan, once. Changing one later is a new migration that publishes a new version.
  for plan in select value from jsonb_array_elements(plans) loop
    if exists (select 1 from public.programs where slug = plan->>'slug') then
      continue;
    end if;
    insert into public.programs (kind, slug, category_id, title, summary, weeks)
    values ('starter', plan->>'slug', plan->>'category', plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into prog;
    insert into public.program_versions (program_id, version, published_at, effective_from, title, summary, weeks)
    values (prog, 1, now(), public.india_today(), plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into ver;
    for s in select value from jsonb_array_elements(plan->'sessions') with ordinality loop
      insert into public.program_sessions (version_id, week, day, position, title)
      values (ver, (s->>'week')::smallint, (s->>'day')::smallint, 1, s->>'title')
      returning id into sess;
      insert into public.session_items (session_id, position, item_id, type, prescription)
        select sess, i.n, (select id from public.content_items where slug = i.v->>'item'), (i.v->>'type')::public.prescription_type, i.v->'prescription'
        from jsonb_array_elements(s->'items') with ordinality i(v, n);
    end loop;
  end loop;
end;
$fn$;
revoke execute on function public.seed_sc_gym_starters() from public, anon, authenticated;

select public.seed_sc_gym_starters();
