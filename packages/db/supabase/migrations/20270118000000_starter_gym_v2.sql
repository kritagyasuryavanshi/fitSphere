-- Starter plans, second version: gym. Built by docs/plans/starter-v2/build.py; do not edit by hand.
-- Decision: docs/memory/decision-starter-plans-v2.md. Research: docs/plans/research/starter-gym-research.md.

select public.seed_starter($cards$[
 {
  "slug": "incline-dumbbell-press",
  "summary": "You press two dumbbells up from your chest while you lie on a bench set at a low slope. It builds the upper chest and the front of the shoulders.",
  "steps": [
   "Setup: set the bench to a low slope, about 30 degrees. Sit with a dumbbell on each thigh.",
   "Lie back and bring the dumbbells to the sides of your chest as you go.",
   "Feet flat, shoulder blades squeezed together and down.",
   "Press both dumbbells up until your arms are straight over your shoulders.",
   "Lower them slowly to the sides of your upper chest, elbows at about 45 degrees.",
   "After the last rep, bring the dumbbells to your chest, lift your knees to meet them, and rock up to sit."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Low slope, not steep."
   },
   {
    "kind": "cue",
    "body": "Shoulder blades pinned."
   },
   {
    "kind": "cue",
    "body": "Slow down, strong up."
   },
   {
    "kind": "drill",
    "title": "Pause press",
    "body": "hold the dumbbells still at the bottom for 1 second on each rep."
   },
   {
    "kind": "easier",
    "body": "lighter dumbbells, or the flat dumbbell bench press."
   },
   {
    "kind": "harder",
    "body": "the next dumbbells up, when every set reaches 12 reps."
   }
  ],
  "faults": [
   {
    "name": "Bench too steep",
    "looks_like": "The bench is almost upright and your shoulders do the work.",
    "cue": "Low slope.",
    "fix": "Set the bench to about 30 degrees.",
    "check_id": null
   },
   {
    "name": "Dumbbells crash together",
    "looks_like": "The dumbbells bang at the top.",
    "cue": "Stop just short.",
    "fix": "Press up and stop with the dumbbells a little apart.",
    "check_id": null
   },
   {
    "name": "Elbows flare",
    "looks_like": "Your elbows point straight out to the sides.",
    "cue": "Elbows in a little.",
    "fix": "Tuck your elbows to about 45 degrees.",
    "check_id": null
   }
  ],
  "safety": "choose dumbbells you can control for every rep. Stop if your shoulders hurt.",
  "dose": [
   {
    "label": "Incline press",
    "value": "2 to 3 x 8 to 12",
    "note": "Rest 90 s to 2 min between sets."
   }
  ],
  "mistakes": "Bench too steep. Dumbbells crash together. Elbows flare."
 },
 {
  "slug": "dumbbell-lateral-raise",
  "new": {
   "cat": "gym",
   "disc": "shoulders",
   "kind": "exercise",
   "title": "Dumbbell lateral raise",
   "min": 5,
   "type": "strength",
   "supports": []
  },
  "summary": "You raise two light dumbbells out to your sides to shoulder height. It builds the side of the shoulders, which makes them look wider.",
  "steps": [
   "Setup: stand tall with a light dumbbell in each hand at your sides.",
   "Bend your elbows a little and keep them that way.",
   "Raise the dumbbells out to your sides, leading with your elbows.",
   "Stop when your arms are level with your shoulders.",
   "Lower them slowly, taking 2 to 3 seconds.",
   "Do not swing your body to get them up."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Lead with the elbows."
   },
   {
    "kind": "cue",
    "body": "Stop at shoulder height."
   },
   {
    "kind": "cue",
    "body": "Slow down."
   },
   {
    "kind": "drill",
    "title": "Seated raise",
    "body": "sit on a bench so you cannot swing. 12 reps."
   },
   {
    "kind": "easier",
    "body": "lighter dumbbells, or one arm at a time holding a post."
   },
   {
    "kind": "harder",
    "body": "more reps, up to 20, before you go heavier."
   }
  ],
  "faults": [
   {
    "name": "Swinging",
    "looks_like": "You rock your body to throw the weights up.",
    "cue": "Body still.",
    "fix": "Use lighter dumbbells and sit down.",
    "check_id": null
   },
   {
    "name": "Shrugging",
    "looks_like": "Your shoulders rise to your ears.",
    "cue": "Shoulders down.",
    "fix": "Lower the weight and stop at shoulder height.",
    "check_id": null
   },
   {
    "name": "Too heavy",
    "looks_like": "You can only raise them half way.",
    "cue": "Light and strict.",
    "fix": "Pick a weight you can raise to shoulder height for 12 reps.",
    "check_id": null
   }
  ],
  "safety": "use light dumbbells. Stop if you feel a pinch in your shoulder.",
  "dose": [
   {
    "label": "Lateral raise",
    "value": "2 x 15",
    "note": "Rest 75 s between sets."
   }
  ],
  "mistakes": "Swinging. Shrugging. Too heavy.",
  "muscles": [
   [
    "side_shoulders",
    true
   ],
   [
    "front_shoulders",
    false
   ],
   [
    "upper_back",
    false
   ]
  ]
 },
 {
  "slug": "standing-calf-raise",
  "new": {
   "cat": "gym",
   "disc": "legs",
   "kind": "exercise",
   "title": "Standing calf raise",
   "min": 5,
   "type": "strength",
   "supports": []
  },
  "summary": "You rise onto your toes and lower your heels slowly. It builds the calves and strong ankles.",
  "steps": [
   "Setup: stand with the balls of your feet on a step or plate, heels hanging off. Hold a rail for balance.",
   "Stand tall with straight knees.",
   "Lower your heels slowly until you feel a stretch in your calves.",
   "Pause for 1 second at the bottom.",
   "Rise as high as you can onto your toes.",
   "Hold for 1 second at the top, then lower slowly."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Full stretch at the bottom."
   },
   {
    "kind": "cue",
    "body": "All the way up."
   },
   {
    "kind": "cue",
    "body": "Slow and steady."
   },
   {
    "kind": "drill",
    "title": "Pause raise",
    "body": "hold 2 seconds at the top and 2 at the bottom. 10 reps."
   },
   {
    "kind": "easier",
    "body": "on the flat floor, both feet."
   },
   {
    "kind": "harder",
    "body": "hold a dumbbell, or do one leg at a time."
   }
  ],
  "faults": [
   {
    "name": "Bouncing",
    "looks_like": "You bounce quickly at the bottom.",
    "cue": "Pause at the bottom.",
    "fix": "Stop for 1 second in the stretch on every rep.",
    "check_id": null
   },
   {
    "name": "Half reps",
    "looks_like": "You move only a little way up and down.",
    "cue": "Full range.",
    "fix": "Lower all the way and rise all the way.",
    "check_id": null
   }
  ],
  "safety": "hold a rail so you do not fall. Stop if your Achilles tendon hurts.",
  "dose": [
   {
    "label": "Calf raise",
    "value": "2 x 15",
    "note": "Rest 75 s between sets."
   }
  ],
  "mistakes": "Bouncing. Half reps.",
  "muscles": [
   [
    "calves",
    true
   ]
  ]
 },
 {
  "slug": "seated-leg-curl",
  "new": {
   "cat": "gym",
   "disc": "legs",
   "kind": "exercise",
   "title": "Seated leg curl",
   "min": 5,
   "type": "strength",
   "supports": []
  },
  "summary": "You bend your knees against a pad on a leg curl machine. It builds the hamstrings at the back of your thighs.",
  "steps": [
   "Setup: sit in the machine with the back of your knees at the edge of the seat. Line up your knees with the machine's pivot.",
   "Put the lower pad just above your heels and lock the thigh pad down on your legs.",
   "Hold the handles and sit tall.",
   "Bend your knees to pull the pad down and under you.",
   "Squeeze for 1 second.",
   "Let the pad rise slowly until your legs are almost straight."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Knees in line with the pivot."
   },
   {
    "kind": "cue",
    "body": "Squeeze at the bottom."
   },
   {
    "kind": "cue",
    "body": "Slow on the way back."
   },
   {
    "kind": "drill",
    "title": "Slow lowering",
    "body": "take 3 seconds to let the pad rise. 10 reps."
   },
   {
    "kind": "easier",
    "body": "a lighter weight. No machine? Lie face down and curl a light dumbbell held between your feet, or slide your heels in on the floor."
   },
   {
    "kind": "harder",
    "body": "the next weight up, when every set reaches 15 reps."
   }
  ],
  "faults": [
   {
    "name": "Hips lift",
    "looks_like": "Your hips rise off the seat as you pull.",
    "cue": "Hips down.",
    "fix": "Lock the thigh pad tight and use a lighter weight.",
    "check_id": null
   },
   {
    "name": "Fast return",
    "looks_like": "The weight stack slams back.",
    "cue": "Slow on the way back.",
    "fix": "Take 2 to 3 seconds to let the pad rise.",
    "check_id": null
   }
  ],
  "safety": "set the machine to fit you before you add weight. Stop if your knees hurt.",
  "dose": [
   {
    "label": "Leg curl",
    "value": "2 x 12",
    "note": "Rest 90 s between sets."
   }
  ],
  "mistakes": "Hips lift. Fast return.",
  "muscles": [
   [
    "hamstrings",
    true
   ],
   [
    "calves",
    false
   ]
  ]
 },
 {
  "slug": "cable-triceps-pushdown",
  "new": {
   "cat": "gym",
   "disc": "arms",
   "kind": "exercise",
   "title": "Cable triceps pushdown",
   "min": 5,
   "type": "strength",
   "supports": []
  },
  "summary": "You push a cable bar or rope down until your arms are straight, keeping your elbows still. It builds the triceps at the back of your arms.",
  "steps": [
   "Setup: set the pulley high and fix a bar or a rope. Stand close, facing it.",
   "Grip the bar and pull your elbows down to your sides.",
   "Lean forward a little and brace your stomach.",
   "Push the bar down until your arms are straight.",
   "Squeeze for 1 second.",
   "Let the bar rise slowly until your forearms are just above level. Your elbows stay at your sides."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Elbows pinned to your sides."
   },
   {
    "kind": "cue",
    "body": "Straight arms at the bottom."
   },
   {
    "kind": "cue",
    "body": "Slow on the way up."
   },
   {
    "kind": "drill",
    "title": "Pause pushdown",
    "body": "hold the bottom for 2 seconds on each rep. 10 reps."
   },
   {
    "kind": "easier",
    "body": "a lighter weight. No cable? Hold one dumbbell overhead in both hands and lower it behind your head."
   },
   {
    "kind": "harder",
    "body": "the next weight up, when every set reaches 15 reps."
   }
  ],
  "faults": [
   {
    "name": "Elbows move",
    "looks_like": "Your elbows swing forward and back.",
    "cue": "Elbows pinned.",
    "fix": "Use a lighter weight and keep your elbows at your sides.",
    "check_id": null
   },
   {
    "name": "Body leans in",
    "looks_like": "You push the weight down with your body weight.",
    "cue": "Body still.",
    "fix": "Stand tall with only a small lean.",
    "check_id": null
   }
  ],
  "safety": "stop if your elbows hurt.",
  "dose": [
   {
    "label": "Pushdown",
    "value": "2 x 12",
    "note": "Rest 75 s between sets."
   }
  ],
  "mistakes": "Elbows move. Body leans in.",
  "muscles": [
   [
    "triceps",
    true
   ]
  ]
 }
]$cards$::jsonb,
  $plan$[
 {
  "slug": "gym-foundations-v2",
  "category": "gym",
  "title": "Gym Foundations",
  "weeks": 8,
  "summary": "Eight weeks to build your first muscle in a gym, 3 full-body days a week, 35 to 55 minutes. Six moves a day, 8 to 20 reps, never to failure. Add reps, then weight, then sets.",
  "sessions": [
   {
    "week": 1,
    "day": 1,
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps each arm. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "Aim for 12 to 20 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Aim for 10 to 15 reps. Pick a weight that leaves about 4 more clean reps."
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
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Aim for 8 to 10 reps each leg. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Aim for 10 to 15 reps. Pick a weight that leaves about 4 more clean reps. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Aim for 10 to 15 reps. Pick a weight that leaves about 4 more clean reps. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "Aim for 12 to 20 reps. Pick a weight that leaves about 4 more clean reps."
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
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps each arm. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Aim for 8 to 12 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "Aim for 12 to 20 reps. Pick a weight that leaves about 4 more clean reps."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "Aim for 12 to 20 reps. Pick a weight that leaves about 4 more clean reps."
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
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 3 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 3 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 2 or 3 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 5,
    "day": 1,
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "week": 5,
    "day": 3,
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 2 or 3 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 or 3 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 5,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 or 3 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 or 3 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 6,
    "day": 1,
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "week": 6,
    "day": 3,
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 2 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 6,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 7,
    "day": 1,
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 1 or 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 1 or 2 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "week": 7,
    "day": 3,
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 2 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 1 or 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 1 or 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 1 or 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 7,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 1 or 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 1 or 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 8,
    "day": 1,
    "title": "Squat, press and row",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "dumbbell-curl",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10."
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
    "week": 8,
    "day": 3,
    "title": "Lunge, press and pull",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 10 reps each leg; stop when 2 more clean reps are left. All sets at 10? Go heavier, back to 8."
     },
     {
      "item": "incline-dumbbell-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "seated-leg-curl",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No machine? See the lesson."
     },
     {
      "item": "cable-triceps-pushdown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "10 to 15 reps; stop when 2 more clean reps are left. All sets at 15? Go heavier, back to 10. No cable? See the lesson."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
    "week": 8,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "gym-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 480
      }
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps each arm; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "8 to 12 reps; stop when 2 more clean reps are left. All sets at 12? Go heavier, back to 8."
     },
     {
      "item": "dumbbell-lateral-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
     },
     {
      "item": "standing-calf-raise",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 20
      },
      "cue": "12 to 20 reps; stop when 2 more clean reps are left. All sets at 20? Go heavier, back to 12."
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
]$plan$::jsonb);

-- The plans these replace: new athletes get the new ones; athletes already in an old one keep it.
select public.retire_starters(array['gym-foundations'], array['gym-foundations-v2']);
