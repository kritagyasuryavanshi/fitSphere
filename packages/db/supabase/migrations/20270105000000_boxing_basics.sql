-- New-user path M2 (docs/plans/new-user-path.md): the Boxing Basics starter plan and the 9 lesson cards it needs.
-- Text: docs/plans/boxing-basics-content.md; plan: docs/plans/boxing-basics-plan.json. The owner delegated card
-- approval to Claude on 2026-12-09, so these cards are published here, with no author and no reviewer.

create function public.seed_boxing_basics()
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  cards jsonb := $cards$[
 {
  "slug": "footwork-basics",
  "summary": "Good footwork keeps you balanced while you move, so you can punch or defend at any moment. The rule is simple: the foot nearest the direction moves first, the other follows, and your feet never cross or come together.",
  "steps": [
   "Setup: start in your stance with your guard up.",
   "To move forward, push off the rear foot and step the lead foot forward about half a foot's length.",
   "Slide the rear foot after it the same distance, so your stance stays the same width.",
   "To move back, push off the lead foot, step the rear foot back, then slide the lead foot after it.",
   "To move to the lead side, step the lead foot first. To move to the rear side, step the rear foot first.",
   "Keep your weight in the middle and your head level. Your head should not bob up and down as you move."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Near foot first."
   },
   {
    "kind": "cue",
    "body": "Small steps, same stance."
   },
   {
    "kind": "cue",
    "body": "Never cross your feet."
   },
   {
    "kind": "cue",
    "body": "Glide, do not hop."
   },
   {
    "kind": "cue",
    "body": "Head level, guard up."
   },
   {
    "kind": "drill",
    "title": "Box steps",
    "body": "step forward, right, back and left to make a square. 5 squares each way."
   },
   {
    "kind": "drill",
    "title": "Mirror shadow",
    "body": "a partner moves slowly; you copy them and keep the same distance."
   },
   {
    "kind": "easier",
    "body": "practise only forward and back, slowly, for the first sessions."
   },
   {
    "kind": "harder",
    "body": "add a jab on every forward step, and keep your feet in stance."
   }
  ],
  "faults": [
   {
    "name": "Crossing the feet",
    "looks_like": "One foot passes the other as you move sideways, and you lose balance for a moment.",
    "cue": "Near foot first.",
    "fix": "Walk slowly sideways along a line on the floor. The moving side's foot always steps first.",
    "check_id": null
   },
   {
    "name": "Feet come together",
    "looks_like": "Your rear foot slides up next to the lead foot, so your stance shrinks to nothing.",
    "cue": "Keep the gap.",
    "fix": "Put two marks on the floor at your stance width. Step and drag, then check that your feet are still on the marks.",
    "check_id": null
   },
   {
    "name": "Steps too big",
    "looks_like": "You take long strides, so your weight lands on one leg and you cannot punch.",
    "cue": "Half a foot at a time.",
    "fix": "Take half-length steps for a full round. Speed comes from many small steps, not big ones.",
    "check_id": null
   },
   {
    "name": "Bouncing up and down",
    "looks_like": "Your head rises and falls with every step.",
    "cue": "Head stays level.",
    "fix": "Move under a doorframe or beside a shelf at head height, and keep your head the same height the whole way.",
    "check_id": null
   },
   {
    "name": "Guard drops when moving",
    "looks_like": "The hands fall while you concentrate on your feet.",
    "cue": "Hands stay home.",
    "fix": "Hold a light towel or pad against each cheek while you practise the steps.",
    "check_id": null
   }
  ],
  "safety": "clear the floor around you first. Wear shoes with grip, or train barefoot on a non-slip floor. Stop if an ankle or knee hurts.",
  "dose": [
   {
    "label": "Footwork rounds",
    "value": "3 x 90 s",
    "note": "Rest 30 s between rounds."
   }
  ],
  "mistakes": "Crossing the feet. Feet come together. Steps too big. Bouncing up and down. Guard drops when moving."
 },
 {
  "slug": "one-two",
  "summary": "The 1-2 is a jab followed straight away by a cross. The jab finds the distance and hides the cross, and the cross lands with your full turn behind it. It is the first combination every boxer learns.",
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Throw the jab, and start bringing it back.",
   "As the jab comes home, turn the rear foot, hip and shoulder, and throw the cross.",
   "Keep the lead glove on your cheek while the cross goes out.",
   "Bring the cross straight back to your guard.",
   "Reset your feet before the next 1-2."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Jab back, cross out."
   },
   {
    "kind": "cue",
    "body": "One smooth rhythm: one-two."
   },
   {
    "kind": "cue",
    "body": "Turn the rear foot on the 2."
   },
   {
    "kind": "cue",
    "body": "Both hands come home."
   },
   {
    "kind": "cue",
    "body": "Reset before the next one."
   },
   {
    "kind": "drill",
    "title": "Slow 1-2",
    "body": "10 combinations at half speed, freezing at the end of each one."
   },
   {
    "kind": "drill",
    "title": "Step and 1-2",
    "body": "step forward and throw a 1-2, then step back to reset. 10 times."
   },
   {
    "kind": "easier",
    "body": "throw the jab and the cross with a short pause, and remove the pause over the session."
   },
   {
    "kind": "harder",
    "body": "throw a double jab and then the cross, as a 1-1-2."
   }
  ],
  "faults": [
   {
    "name": "Pause between punches",
    "looks_like": "There is a gap after the jab, so the partner sees the cross coming.",
    "cue": "One-two, not one... two.",
    "fix": "Say \"one-two\" out loud as you punch. Start slowly and keep the rhythm even.",
    "check_id": null
   },
   {
    "name": "Jab left out",
    "looks_like": "The jab stays out while the cross goes, so both arms are extended at once.",
    "cue": "Jab back, cross out.",
    "fix": "Throw the 1-2 at half speed and feel the jab return as the cross leaves.",
    "check_id": null
   },
   {
    "name": "No turn on the cross",
    "looks_like": "The cross is thrown with the arm only, because the rear foot stays flat.",
    "cue": "Turn the rear foot on the 2.",
    "fix": "Practise the turn alone 10 times, then add the punches.",
    "check_id": null
   },
   {
    "name": "Falling forward",
    "looks_like": "Your head goes past the lead knee after the cross.",
    "cue": "Head over the lead foot.",
    "fix": "Freeze at the end of each 1-2 and check your balance before you return.",
    "check_id": null
   },
   {
    "name": "Guard drops after",
    "looks_like": "Both hands drop once the combination ends.",
    "cue": "Both hands come home.",
    "fix": "Touch both gloves to your cheeks after every 1-2.",
    "check_id": null
   }
  ],
  "safety": "speed comes before power. Wrap your hands and wear gloves on a bag. Do not lock either elbow.",
  "dose": [
   {
    "label": "1-2 rounds",
    "value": "3 x 90 s",
    "note": "Rest 45 s between rounds."
   }
  ],
  "mistakes": "Pause between punches. Jab left out. No turn on the cross. Falling forward. Guard drops after the combination."
 },
 {
  "slug": "skipping",
  "summary": "Skipping builds light feet, rhythm and fitness for boxing. Keep the jumps small and quick, turn the rope with your wrists, and land softly on the balls of your feet.",
  "steps": [
   "Setup: stand on the middle of the rope and pull the handles up to about chest height to check the length.",
   "Hold the handles loosely, with your elbows close to your sides.",
   "Turn the rope with small circles of your wrists, not your whole arms.",
   "Jump just high enough for the rope to pass, about 2 to 3 cm.",
   "Land softly on the balls of your feet, with your knees a little bent.",
   "Breathe steadily and keep your shoulders relaxed."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Small jumps."
   },
   {
    "kind": "cue",
    "body": "Wrists turn the rope."
   },
   {
    "kind": "cue",
    "body": "Elbows by your sides."
   },
   {
    "kind": "cue",
    "body": "Land soft on the balls of the feet."
   },
   {
    "kind": "cue",
    "body": "Steady breathing."
   },
   {
    "kind": "drill",
    "title": "Ghost skipping",
    "body": "skip with no rope, turning your wrists, for 30 s."
   },
   {
    "kind": "drill",
    "title": "Basic bounce",
    "body": "30 s skipping, 30 s rest, 5 times."
   },
   {
    "kind": "easier",
    "body": "skip without the rope, or step over the rope one foot at a time."
   },
   {
    "kind": "harder",
    "body": "alternate feet like jogging on the spot, then add short bursts of fast skipping."
   }
  ],
  "faults": [
   {
    "name": "Jumping too high",
    "looks_like": "You jump well clear of the rope and tire fast.",
    "cue": "Just clear it.",
    "fix": "Skip on a soft mat and aim to make almost no sound.",
    "check_id": null
   },
   {
    "name": "Big arm circles",
    "looks_like": "Your whole arms swing the rope in wide circles.",
    "cue": "Wrists, not arms.",
    "fix": "Hold the handles with your elbows touching your ribs and turn only your wrists.",
    "check_id": null
   },
   {
    "name": "Landing on the heels",
    "looks_like": "You land flat or on your heels with a thud.",
    "cue": "Balls of the feet.",
    "fix": "Skip without the rope for 30 s, staying on the balls of your feet, then add the rope.",
    "check_id": null
   },
   {
    "name": "Wrong rope length",
    "looks_like": "The rope catches your feet or slaps the floor far in front.",
    "cue": "Handles to the chest.",
    "fix": "Stand on the middle of the rope. The handles should reach about your chest. Tie a knot to shorten it.",
    "check_id": null
   },
   {
    "name": "Holding your breath",
    "looks_like": "You go red and stop after a few seconds.",
    "cue": "Breathe out every few jumps.",
    "fix": "Count out loud as you skip, which forces you to breathe.",
    "check_id": null
   }
  ],
  "safety": "skip on a wooden floor, rubber mat or smooth ground, not on concrete. Wear shoes with cushioning. Stop if your shins or calves hurt sharply.",
  "dose": [
   {
    "label": "Skipping rounds",
    "value": "3 x 60 s",
    "note": "Rest 60 s between rounds."
   }
  ],
  "mistakes": "Jumping too high. Big arm circles. Landing on the heels. Wrong rope length. Holding your breath."
 },
 {
  "slug": "parry",
  "summary": "A parry turns a straight punch aside with a small push of your glove, so it misses. It keeps you in range to punch back. The move is short and close to your face, never a big swat.",
  "steps": [
   "Setup: start in your stance with your guard up.",
   "As a jab comes, turn your rear glove a little and push the punch across, just enough to move it off line.",
   "Keep the move short: your glove travels only a few centimetres.",
   "Keep your lead hand home while you parry.",
   "Bring the parrying hand straight back to your cheek.",
   "Punch back straight away, with a jab or a 1-2."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Small push, not a swat."
   },
   {
    "kind": "cue",
    "body": "Meet it close to your face."
   },
   {
    "kind": "cue",
    "body": "Eyes on the punch."
   },
   {
    "kind": "cue",
    "body": "Hand straight back home."
   },
   {
    "kind": "cue",
    "body": "Parry, then punch."
   },
   {
    "kind": "drill",
    "title": "Slow parries",
    "body": "a partner throws slow jabs with an open glove; you parry 10 each side."
   },
   {
    "kind": "drill",
    "title": "Parry and jab",
    "body": "parry the jab, then jab back, 10 times."
   },
   {
    "kind": "easier",
    "body": "practise the parry movement alone in front of a mirror."
   },
   {
    "kind": "harder",
    "body": "a partner mixes jabs and crosses at a slow pace; you parry each one and counter."
   }
  ],
  "faults": [
   {
    "name": "Reaching for the punch",
    "looks_like": "Your glove goes out to meet the jab far from your face, which opens a gap.",
    "cue": "Let it come to you.",
    "fix": "A partner throws very slow jabs. Wait until the glove is almost at your face before you parry.",
    "check_id": null
   },
   {
    "name": "Swatting",
    "looks_like": "Your hand swings wide across your body, so your face is open after the parry.",
    "cue": "A small push.",
    "fix": "Keep the parrying glove within the width of your face.",
    "check_id": null
   },
   {
    "name": "Both hands move",
    "looks_like": "The lead hand drops or reaches while the rear hand parries.",
    "cue": "One hand works, one stays home.",
    "fix": "Hold a light pad against your cheek with the hand that is not parrying.",
    "check_id": null
   },
   {
    "name": "Eyes close",
    "looks_like": "You blink or turn your head as the punch comes.",
    "cue": "Watch the chest.",
    "fix": "Look at your partner's chest, not the glove, and start with very slow punches.",
    "check_id": null
   },
   {
    "name": "No return",
    "looks_like": "You parry and then stand still.",
    "cue": "Parry, then punch.",
    "fix": "After every parry, throw a jab straight back.",
    "check_id": null
   }
  ],
  "safety": "partner drills use slow, light, open-glove punches only. Wear gloves. Stop if your wrist hurts.",
  "dose": [
   {
    "label": "Parry rounds",
    "value": "3 x 60 s",
    "note": "Rest 30 s between rounds."
   }
  ],
  "mistakes": "Reaching for the punch. Swatting. Both hands move. Eyes close. No return after the parry."
 },
 {
  "slug": "pivot",
  "summary": "The pivot turns your body on the ball of your lead foot to change angle. It moves you off the line of attack and lets you punch from a new side. It is a small, quick turn, not a spin.",
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Keep your weight on the ball of your lead foot.",
   "Swing your rear foot around behind you, turning on the lead foot, about a quarter turn.",
   "Turn your shoulders and hips with the rear foot, so you still face your target.",
   "Finish in your normal stance, at the new angle.",
   "Keep your guard up and your eyes on your partner throughout."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Turn on the ball of the lead foot."
   },
   {
    "kind": "cue",
    "body": "Rear foot swings behind."
   },
   {
    "kind": "cue",
    "body": "Quarter turn, not a spin."
   },
   {
    "kind": "cue",
    "body": "End in your stance."
   },
   {
    "kind": "cue",
    "body": "Eyes stay on target."
   },
   {
    "kind": "drill",
    "title": "Clock pivots",
    "body": "pivot a quarter turn 4 times to go all the way round, then go back the other way."
   },
   {
    "kind": "drill",
    "title": "Jab and pivot",
    "body": "jab, then pivot to the lead side, 10 times."
   },
   {
    "kind": "easier",
    "body": "practise the turn slowly, holding a wall for balance."
   },
   {
    "kind": "harder",
    "body": "jab, pivot, then throw a 1-2 from the new angle."
   }
  ],
  "faults": [
   {
    "name": "Turning on the heel",
    "looks_like": "The lead heel stays down, so the turn is stiff and slow.",
    "cue": "Ball of the foot.",
    "fix": "Lift the lead heel a little before you turn and practise slowly.",
    "check_id": null
   },
   {
    "name": "Spinning too far",
    "looks_like": "You turn so far that you face away from your partner.",
    "cue": "Quarter turn.",
    "fix": "Mark the floor with tape and turn only a quarter, then check your stance.",
    "check_id": null
   },
   {
    "name": "Stance lost",
    "looks_like": "The feet end up in a line or too close together.",
    "cue": "End in your stance.",
    "fix": "Freeze after each pivot and check your feet before the next one.",
    "check_id": null
   },
   {
    "name": "Eyes leave the target",
    "looks_like": "Your head turns away during the pivot.",
    "cue": "Eyes on target.",
    "fix": "Fix your eyes on a point on the wall and keep them there through the turn.",
    "check_id": null
   },
   {
    "name": "Guard drops",
    "looks_like": "The hands drop as you turn.",
    "cue": "Guard up through the turn.",
    "fix": "Pivot slowly with your gloves touching your cheeks.",
    "check_id": null
   }
  ],
  "safety": "pivot on a clean floor, not on a sticky mat that can grip the shoe and twist the knee. Stop if your knee hurts.",
  "dose": [
   {
    "label": "Pivot rounds",
    "value": "3 x 60 s",
    "note": "Rest 30 s between rounds."
   }
  ],
  "mistakes": "Turning on the heel. Spinning too far. Stance lost. Eyes leave the target. Guard drops in the pivot."
 },
 {
  "slug": "shadow-boxing",
  "summary": "Shadow boxing is boxing with no target. You move, punch and defend against an imaginary partner. It builds technique, footwork, breathing and fitness, and it needs no kit.",
  "steps": [
   "Setup: start in your stance with your guard up, with space to move around you.",
   "Move with your footwork for a few seconds, staying light.",
   "Throw the punches you know: jabs, crosses and 1-2s.",
   "After each punch or combination, move or defend: step back, slip or parry.",
   "Picture a partner in front of you and keep your eyes at their head height.",
   "Breathe out with every punch and keep a steady pace for the whole round."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Picture a partner."
   },
   {
    "kind": "cue",
    "body": "Punch, then move."
   },
   {
    "kind": "cue",
    "body": "Breathe out on every punch."
   },
   {
    "kind": "cue",
    "body": "Steady pace for the whole round."
   },
   {
    "kind": "cue",
    "body": "Technique first, speed second."
   },
   {
    "kind": "drill",
    "title": "Theme rounds",
    "body": "one round of only jabs, one of only 1-2s, one of punch and move."
   },
   {
    "kind": "drill",
    "title": "Mirror round",
    "body": "a round side on to a mirror, checking your guard after each punch."
   },
   {
    "kind": "easier",
    "body": "1-minute rounds, with only the jab and footwork."
   },
   {
    "kind": "harder",
    "body": "add slips and parries after every combination, and 3-minute rounds."
   }
  ],
  "faults": [
   {
    "name": "Standing still",
    "looks_like": "You throw punches from one spot without moving.",
    "cue": "Punch, then move.",
    "fix": "After every combination, take at least one step.",
    "check_id": null
   },
   {
    "name": "Sloppy punches",
    "looks_like": "Punches get wide and lazy as you tire.",
    "cue": "Every punch clean.",
    "fix": "Slow down. Ten clean punches beat fifty sloppy ones.",
    "check_id": null
   },
   {
    "name": "Guard drops",
    "looks_like": "The hands sit low between punches.",
    "cue": "Hands home.",
    "fix": "Touch your cheek after every punch for a full round.",
    "check_id": null
   },
   {
    "name": "Holding your breath",
    "looks_like": "You stop breathing and tire in the first minute.",
    "cue": "Breathe out on every punch.",
    "fix": "Make a short \"tss\" sound with each punch.",
    "check_id": null
   },
   {
    "name": "Going too hard too early",
    "looks_like": "You start fast and fade badly.",
    "cue": "Same pace start to finish.",
    "fix": "Aim to finish the round as busy as you started.",
    "check_id": null
   }
  ],
  "safety": "clear the space around you. Do not lock your elbows on punches. Stop if your shoulder hurts.",
  "dose": [
   {
    "label": "Shadow rounds",
    "value": "3 x 2 min",
    "note": "Rest 60 s between rounds."
   }
  ],
  "mistakes": "Standing still. Sloppy punches. Guard drops. Holding your breath. Going too hard too early."
 },
 {
  "slug": "lead-hook",
  "summary": "The lead hook is a short, curved punch with your lead hand. Its power comes from turning your lead foot, hip and shoulder together, not from swinging the arm. Keep it short and tight.",
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Shift a little weight onto your lead leg.",
   "Turn your lead foot, hip and shoulder together toward your rear side.",
   "Let the lead arm come round with the turn, bent at about 90 degrees, with the elbow level with the fist.",
   "Keep your rear glove on your cheek.",
   "Turn back and bring the hand straight home to your guard."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Turn the lead foot."
   },
   {
    "kind": "cue",
    "body": "Elbow level with the fist."
   },
   {
    "kind": "cue",
    "body": "Short and tight."
   },
   {
    "kind": "cue",
    "body": "Rear hand stays home."
   },
   {
    "kind": "cue",
    "body": "The body turns, the arm follows."
   },
   {
    "kind": "drill",
    "title": "Turn only",
    "body": "10 slow turns of the lead foot, hip and shoulder with the arm held at 90 degrees."
   },
   {
    "kind": "drill",
    "title": "Jab, hook",
    "body": "jab, then lead hook, at half speed, 10 times."
   },
   {
    "kind": "easier",
    "body": "practise the hook at half speed with no target, focusing on the turn."
   },
   {
    "kind": "harder",
    "body": "throw a 1-2, then the lead hook, as a 1-2-3."
   }
  ],
  "faults": [
   {
    "name": "Arm swing",
    "looks_like": "The arm swings wide in a big loop, and the body does not turn.",
    "cue": "The body turns, the arm follows.",
    "fix": "Hold the arm still at 90 degrees and practise only the turn of the foot, hip and shoulder.",
    "check_id": null
   },
   {
    "name": "Elbow drops",
    "looks_like": "The elbow sits low, so the punch comes up like a scoop.",
    "cue": "Elbow level with the fist.",
    "fix": "Throw slow hooks in a mirror and check that the forearm is flat.",
    "check_id": null
   },
   {
    "name": "Lead foot does not turn",
    "looks_like": "The lead foot stays still, so the knee twists and the punch is weak.",
    "cue": "Turn the lead foot.",
    "fix": "Turn the lead heel out as you hook, like squashing a bug.",
    "check_id": null
   },
   {
    "name": "Wind-up",
    "looks_like": "The hand pulls back before the hook.",
    "cue": "Straight from the guard.",
    "fix": "Start each hook from your guard, with no movement first.",
    "check_id": null
   },
   {
    "name": "Rear hand drops",
    "looks_like": "The rear glove leaves your face as you hook.",
    "cue": "Rear hand stays home.",
    "fix": "Hold a light pad against your cheek with the rear glove.",
    "check_id": null
   }
  ],
  "safety": "turn the lead foot with the punch to protect your knee. Start slowly, and wrap your hands and wear gloves on a bag. Stop if your knee or shoulder hurts.",
  "dose": [
   {
    "label": "Lead hook rounds",
    "value": "3 x 60 s",
    "note": "Rest 30 s between rounds."
   }
  ],
  "mistakes": "Arm swing. Elbow drops. Lead foot does not turn. Wind-up before the hook. Rear hand drops."
 },
 {
  "slug": "boxing-warm-up",
  "new": {
   "disc": "technical",
   "kind": "drill",
   "title": "Boxing warm-up",
   "min": 6,
   "type": "conditioning"
  },
  "summary": "A 6-minute warm-up before every boxing session. It raises your heart rate, loosens your shoulders, hips and ankles, and wakes up your footwork, so you train better and lower your risk of a strain.",
  "steps": [
   "Setup: stand in a clear space. No kit needed.",
   "March or jog on the spot for 1 minute, getting a little faster.",
   "Do 10 big arm circles forward and 10 backward, then 10 shoulder rolls.",
   "Do 10 hip circles each way, then 10 slow bodyweight squats.",
   "Do 10 ankle circles on each foot, then 30 s of light bouncing on the balls of your feet.",
   "Finish with 1 minute of easy shadow boxing in your stance."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Start easy, build up."
   },
   {
    "kind": "cue",
    "body": "Big, smooth circles."
   },
   {
    "kind": "cue",
    "body": "Light on your feet."
   },
   {
    "kind": "cue",
    "body": "Breathe steadily."
   },
   {
    "kind": "cue",
    "body": "Finish ready to box."
   },
   {
    "kind": "drill",
    "title": "Warm-up flow",
    "body": "do the six steps in order without stopping."
   },
   {
    "kind": "easier",
    "body": "march instead of jogging, and do half the circles."
   },
   {
    "kind": "harder",
    "body": "jog with high knees, and add 30 s of skipping before the shadow boxing."
   }
  ],
  "faults": [
   {
    "name": "Skipping the warm-up",
    "looks_like": "You start punching hard from cold.",
    "cue": "Six minutes first.",
    "fix": "Treat the warm-up as part of the session, not an extra.",
    "check_id": null
   },
   {
    "name": "Going too hard",
    "looks_like": "You are out of breath before the session starts.",
    "cue": "Warm, not tired.",
    "fix": "Keep the warm-up at a pace where you can still talk.",
    "check_id": null
   },
   {
    "name": "Rushed circles",
    "looks_like": "Arm and hip circles are small and fast.",
    "cue": "Big, smooth circles.",
    "fix": "Count each circle slowly out loud.",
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
  "mistakes": "Skipping the warm-up. Going too hard. Rushed circles."
 },
 {
  "slug": "boxing-cool-down",
  "new": {
   "disc": "technical",
   "kind": "drill",
   "title": "Boxing cool-down",
   "min": 5,
   "type": "conditioning"
  },
  "summary": "A 5-minute cool-down after every boxing session. It brings your breathing back to normal and gently stretches the muscles you used most: shoulders, chest, hips and calves.",
  "steps": [
   "Setup: walk slowly around the room for 1 minute and let your breathing settle.",
   "Cross-body shoulder stretch: pull each arm across your chest for 20 s.",
   "Chest stretch: hold your hands together behind your back and lift a little, for 20 s.",
   "Hip flexor stretch: kneel on one knee and push the hip gently forward, 20 s each side.",
   "Calf stretch: hands on a wall, one leg back with the heel down, 20 s each side.",
   "Finish with 5 slow, deep breaths."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Slow down first."
   },
   {
    "kind": "cue",
    "body": "Stretch gently, never bounce."
   },
   {
    "kind": "cue",
    "body": "Breathe out into each stretch."
   },
   {
    "kind": "cue",
    "body": "Hold each one 20 s."
   },
   {
    "kind": "cue",
    "body": "Leave calm."
   },
   {
    "kind": "drill",
    "title": "Cool-down flow",
    "body": "do the six steps in order."
   },
   {
    "kind": "easier",
    "body": "do the stretches standing, holding a wall for balance."
   },
   {
    "kind": "harder",
    "body": "hold each stretch for 30 s and add a slow forward fold."
   }
  ],
  "faults": [
   {
    "name": "Stopping dead",
    "looks_like": "You finish the last round and sit straight down.",
    "cue": "Walk first.",
    "fix": "Walk for a full minute before any stretch.",
    "check_id": null
   },
   {
    "name": "Bouncing in stretches",
    "looks_like": "You bounce to go further into a stretch.",
    "cue": "Hold, do not bounce.",
    "fix": "Go to a gentle pull and hold still for 20 s.",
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
  "mistakes": "Stopping dead. Bouncing in stretches. Stretching into pain."
 }
]$cards$;
  plan jsonb := $plan${
 "slug": "boxing-basics",
 "category": "boxing",
 "title": "Boxing Basics",
 "weeks": 4,
 "summary": "Four weeks from zero, 3 sessions a week, about 30 minutes each. Learn your stance, guard and footwork, then the jab, the cross, simple defence and your first combinations. No bag needed.",
 "sessions": [
  {
   "week": 1,
   "day": 1,
   "title": "Stance and guard",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "stance",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "guard",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Moving in stance",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "stance",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "footwork-basics",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "guard",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Your first jab",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "footwork-basics",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "jab",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Jab and cross",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "jab",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "cross",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Rope and the 1-2",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "skipping",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 60
     }
    },
    {
     "item": "one-two",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 45
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Straight punches",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "jab",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "cross",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "one-two",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 45
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Slip and parry",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "slip",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "parry",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Angles and shadow boxing",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "skipping",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 60
     }
    },
    {
     "item": "pivot",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "shadow-boxing",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 120,
      "rest_s": 60
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Defend and counter",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "slip",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "parry",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "shadow-boxing",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 120,
      "rest_s": 60
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "The lead hook",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "lead-hook",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 60,
      "rest_s": 30
     }
    },
    {
     "item": "one-two",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 45
     }
    },
    {
     "item": "boxing-cool-down",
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
   "title": "Hooks on the move",
   "items": [
    {
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "skipping",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 60
     }
    },
    {
     "item": "lead-hook",
     "type": "rounds",
     "prescription": {
      "rounds": 2,
      "work_s": 90,
      "rest_s": 30
     }
    },
    {
     "item": "shadow-boxing",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 120,
      "rest_s": 60
     }
    },
    {
     "item": "boxing-cool-down",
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
     "item": "boxing-warm-up",
     "type": "time",
     "prescription": {
      "seconds": 360
     }
    },
    {
     "item": "one-two",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 90,
      "rest_s": 45
     }
    },
    {
     "item": "shadow-boxing",
     "type": "rounds",
     "prescription": {
      "rounds": 3,
      "work_s": 120,
      "rest_s": 60
     }
    },
    {
     "item": "boxing-cool-down",
     "type": "time",
     "prescription": {
      "seconds": 300
     }
    }
   ]
  }
 ]
}$plan$;
  r jsonb;
  s jsonb;
  item uuid;
  prog uuid;
  ver uuid;
  sess uuid;
begin
  -- The 5 movement cards from 20270102000000_movement_cards.sql, if still waiting for review.
  update public.content_items set status = 'published', published_at = now()
  where slug in ('stance', 'guard', 'jab', 'cross', 'slip') and status = 'in_review' and author_id is null and not is_sample;

  for r in select value from jsonb_array_elements(cards) loop
    item := null;
    -- A sample of the same slug is replaced. A slug that is real work (no longer a sample) is never overwritten.
    update public.content_items set
      summary = r->>'summary', mistakes = r->>'mistakes', safety = r->>'safety', dose = r->'dose',
      is_sample = false, status = 'published', published_at = now(), author_id = null, reviewed_by = null, review_note = null
    where slug = r->>'slug' and is_sample
    returning id into item;
    if item is null and r ? 'new' and not exists (select 1 from public.content_items where slug = r->>'slug') then
      insert into public.content_items (discipline_id, kind, slug, title, summary, level, duration_min, drill_type, mistakes, safety, dose, is_sample, status, published_at)
      values ((select id from public.disciplines where category_id = 'boxing' and slug = r->'new'->>'disc'),
        (r->'new'->>'kind')::public.content_kind, r->>'slug', r->'new'->>'title', r->>'summary', 'beginner', (r->'new'->>'min')::smallint,
        r->'new'->>'type', r->>'mistakes', r->>'safety', r->'dose', false, 'published', now())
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

  -- The plan, once. Changing it later is a new migration that publishes a new version.
  if exists (select 1 from public.programs where slug = plan->>'slug') then
    return;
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
end;
$fn$;
revoke execute on function public.seed_boxing_basics() from public, anon, authenticated;

select public.seed_boxing_basics();
