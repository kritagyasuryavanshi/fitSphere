// Which exercises aim at which part of a muscle: the most direct and simple first, loaded and hard ones last. The public database only says "chest" or "shoulders".
// The names match the 3D body (gymNames in scripts/build-body.mjs). The ids are the database's own.
// Chosen by the angle or movement (incline for the upper chest, reverse flyes for the rear delt). Not coach-reviewed.
// Left out: stretches, foam rolling, weighted neck work and heavy deadlifts (too risky to suggest to a beginner).
export const PARTS: Record<string, string[]> = {
  'Upper chest': ['Barbell_Incline_Bench_Press_-_Medium_Grip', 'Incline_Dumbbell_Press', 'Smith_Machine_Incline_Bench_Press', 'Leverage_Incline_Chest_Press', 'Low_Cable_Crossover', 'Incline_Dumbbell_Flyes', 'Incline_Cable_Flye', 'Hammer_Grip_Incline_DB_Bench_Press', 'Incline_Cable_Chest_Press', 'Incline_Dumbbell_Bench_With_Palms_Facing_In', 'Incline_Dumbbell_Flyes_-_With_A_Twist', 'Push-Ups_With_Feet_Elevated'],
  'Mid chest': ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Machine_Bench_Press', 'Pushups', 'Butterfly', 'Dumbbell_Flyes', 'Leverage_Chest_Press', 'Cable_Chest_Press', 'Smith_Machine_Bench_Press', 'Standing_Cable_Chest_Press', 'Flat_Bench_Cable_Flyes', 'Dumbbell_Bench_Press_with_Neutral_Grip', 'One_Arm_Dumbbell_Bench_Press', 'Wide-Grip_Barbell_Bench_Press', 'Push-Up_Wide'],
  'Lower chest': ['Leverage_Decline_Chest_Press', 'Cable_Crossover', 'Incline_Push-Up', 'Decline_Dumbbell_Bench_Press', 'Decline_Barbell_Bench_Press', 'Dips_-_Chest_Version', 'Smith_Machine_Decline_Press', 'Decline_Smith_Press', 'Decline_Dumbbell_Flyes', 'Incline_Push-Up_Medium', 'Incline_Push-Up_Wide', 'Wide-Grip_Decline_Barbell_Bench_Press'],
  'Front delt': ['Machine_Shoulder_Military_Press', 'Dumbbell_Shoulder_Press', 'Front_Dumbbell_Raise', 'Standing_Military_Press', 'Front_Cable_Raise', 'Arnold_Dumbbell_Press', 'Leverage_Shoulder_Press', 'Barbell_Shoulder_Press', 'Front_Plate_Raise', 'Seated_Barbell_Military_Press', 'Seated_Dumbbell_Press', 'Standing_Dumbbell_Press', 'Front_Two-Dumbbell_Raise', 'Front_Incline_Dumbbell_Raise', 'Smith_Machine_Overhead_Shoulder_Press', 'Cable_Shoulder_Press', 'Handstand_Push-Ups'],
  'Side delt': ['Standing_Low-Pulley_Deltoid_Raise', 'Side_Lateral_Raise', 'Seated_Side_Lateral_Raise', 'Lateral_Raise_-_With_Bands', 'One-Arm_Side_Laterals', 'One-Arm_Incline_Lateral_Raise', 'Power_Partials'],
  'Rear delt': ['Reverse_Machine_Flyes', 'Seated_Bent-Over_Rear_Delt_Raise', 'Cable_Rear_Delt_Fly', 'Face_Pull', 'Reverse_Flyes', 'Cable_Seated_Lateral_Raise', 'Lying_Rear_Delt_Raise', 'Cable_Rope_Rear-Delt_Rows', 'Barbell_Rear_Delt_Row', 'Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench', 'Dumbbell_Lying_Rear_Lateral_Raise', 'Dumbbell_Lying_One-Arm_Rear_Lateral_Raise', 'Bent_Over_Low-Pulley_Side_Lateral', 'Back_Flyes_-_With_Bands', 'Band_Pull_Apart', 'Sled_Reverse_Flye', 'Reverse_Flyes_With_External_Rotation'],
  'Rotator cuff': ['External_Rotation_with_Band', 'External_Rotation_with_Cable', 'External_Rotation', 'Internal_Rotation_with_Band', 'Cable_Internal_Rotation'],
  'Upper traps': ['Dumbbell_Shrug', 'Barbell_Shrug', 'Cable_Shrugs', 'Leverage_Shrug', 'Calf-Machine_Shoulder_Shrug'],
  'Mid traps': ['Dumbbell_Incline_Row', 'Middle_Back_Shrug', 'Seated_Cable_Rows', 'Lying_T-Bar_Row', 'Face_Pull', 'Band_Pull_Apart'],
  'Lower traps': ['Scapular_Pull-Up', 'Straight_Raises_on_Incline_Bench'],
  'Middle back': ['Seated_Cable_Rows', 'Dumbbell_Incline_Row', 'Lying_T-Bar_Row', 'Bent_Over_Barbell_Row', 'Inverted_Row', 'One-Arm_Dumbbell_Row', 'T-Bar_Row_with_Handle', 'Smith_Machine_Bent_Over_Row', 'Bent_Over_Two-Dumbbell_Row', 'Leverage_High_Row'],
  Lats: ['Wide-Grip_Lat_Pulldown', 'Straight-Arm_Pulldown', 'Band_Assisted_Pull-Up', 'V-Bar_Pulldown', 'One_Arm_Lat_Pulldown', 'Pullups', 'Chin-Up', 'Close-Grip_Front_Lat_Pulldown', 'Underhand_Cable_Pulldowns', 'Rope_Straight-Arm_Pulldown', 'Weighted_Pull_Ups'],
  'Lower back': ['Hyperextensions_Back_Extensions', 'Superman'],
  Abs: ['Crunches', 'Reverse_Crunch', 'Exercise_Ball_Crunch', 'Decline_Crunch', 'Ab_Crunch_Machine', 'Sit-Up', 'Cable_Crunch', 'Ab_Roller', 'Barbell_Ab_Rollout_-_On_Knees'],
  Obliques: ['Oblique_Crunches', 'Cross-Body_Crunch', 'Air_Bike', 'Russian_Twist', 'Standing_Cable_Wood_Chop', 'Dumbbell_Side_Bend', 'Decline_Oblique_Crunch', 'Standing_Cable_Lift', 'Cable_Russian_Twists', 'Pallof_Press_With_Rotation', 'Landmine_180s'],
  'Deep core': ['Dead_Bug', 'Plank', 'Pallof_Press', 'Stomach_Vacuum'],
  Biceps: ['Barbell_Curl', 'Dumbbell_Bicep_Curl', 'Incline_Dumbbell_Curl', 'Preacher_Curl', 'Concentration_Curls', 'Standing_Biceps_Cable_Curl', 'EZ-Bar_Curl', 'Spider_Curl', 'Machine_Bicep_Curl', 'Seated_Dumbbell_Curl'],
  'Brachialis (under biceps)': ['Hammer_Curls', 'Cross_Body_Hammer_Curl', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Incline_Hammer_Curls', 'Preacher_Hammer_Dumbbell_Curl', 'Alternate_Hammer_Curl', 'Reverse_Barbell_Curl', 'Reverse_Cable_Curl'],
  Triceps: ['Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown', 'Tricep_Dumbbell_Kickback', 'Cable_Rope_Overhead_Triceps_Extension', 'Standing_Dumbbell_Triceps_Extension', 'Close-Grip_Barbell_Bench_Press', 'EZ-Bar_Skullcrusher', 'Push-Ups_-_Close_Triceps_Position', 'Dips_-_Triceps_Version', 'Bench_Dips'],
  'Inner forearm': ['Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 'Seated_Dumbbell_Palms-Up_Wrist_Curl', 'Cable_Wrist_Curl', 'Seated_Palm-Up_Barbell_Wrist_Curl', 'Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl', 'Finger_Curls', 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench'],
  'Outer forearm': ['Palms-Down_Wrist_Curl_Over_A_Bench', 'Seated_Dumbbell_Palms-Down_Wrist_Curl', 'Seated_Palms-Down_Barbell_Wrist_Curl', 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench', 'Wrist_Roller', 'Reverse_Barbell_Curl'],
  Glutes: ['Butt_Lift_Bridge', 'Barbell_Hip_Thrust', 'One-Legged_Cable_Kickback', 'Glute_Kickback', 'Single_Leg_Glute_Bridge', 'Barbell_Glute_Bridge', 'Pull_Through', 'Hip_Extension_with_Bands', 'Step-up_with_Knee_Raise'],
  'Side glutes': ['Thigh_Abductor', 'Monster_Walk'],
  'Inner thigh': ['Thigh_Adductor', 'Band_Hip_Adductions', 'Cable_Hip_Adduction'],
  Quads: ['Leg_Extensions', 'Leg_Press', 'Goblet_Squat', 'Barbell_Squat', 'Hack_Squat', 'Split_Squat_with_Dumbbells', 'Dumbbell_Lunges', 'Barbell_Walking_Lunge', 'Smith_Machine_Squat', 'Single-Leg_Leg_Extension', 'Front_Barbell_Squat', 'Weighted_Sissy_Squat'],
  Hamstrings: ['Lying_Leg_Curls', 'Seated_Leg_Curl', 'Romanian_Deadlift', 'Standing_Leg_Curl', 'Ball_Leg_Curl', 'Stiff-Legged_Dumbbell_Deadlift', 'Stiff-Legged_Barbell_Deadlift', 'Good_Morning', 'Glute_Ham_Raise'],
  'Hip flexors': ['Hip_Flexion_with_Band', 'Flat_Bench_Lying_Leg_Raise', 'Knee_Hip_Raise_On_Parallel_Bars'],
  'Upper calves': ['Standing_Calf_Raises', 'Calf_Press_On_The_Leg_Press_Machine', 'Smith_Machine_Calf_Raise', 'Donkey_Calf_Raises', 'Standing_Dumbbell_Calf_Raise', 'Calf_Raises_-_With_Bands', 'Standing_Barbell_Calf_Raise', 'Rocking_Standing_Calf_Raise'],
  'Lower calves': ['Seated_Calf_Raise', 'Barbell_Seated_Calf_Raise', 'Dumbbell_Seated_One-Leg_Calf_Raise'],
  Shins: ['Wall_Toe_Raise', 'Smith_Machine_Reverse_Calf_Raises'],
  'Side ribs (serratus)': ['Barbell_Incline_Shoulder_Raise', 'Dumbbell_Incline_Shoulder_Raise'],
  'Front neck': ['Isometric_Neck_Exercise_-_Front_And_Back'],
  'Side neck': ['Isometric_Neck_Exercise_-_Sides'],
  'Back neck': ['Isometric_Neck_Exercise_-_Front_And_Back'],
};

/** The database's muscle -> its parts, in the order a mixed list takes one from each. */
export const GROUP_PARTS: Record<string, string[]> = {
  neck: ['Front neck', 'Back neck', 'Side neck'],
  traps: ['Upper traps', 'Mid traps', 'Lower traps'],
  shoulders: ['Side delt', 'Front delt', 'Rear delt', 'Rotator cuff'],
  chest: ['Upper chest', 'Mid chest', 'Lower chest'],
  biceps: ['Biceps', 'Brachialis (under biceps)'],
  triceps: ['Triceps'],
  forearms: ['Inner forearm', 'Outer forearm'],
  abdominals: ['Abs', 'Obliques', 'Deep core'],
  'middle back': ['Middle back'],
  lats: ['Lats'],
  'lower back': ['Lower back'],
  glutes: ['Glutes'],
  abductors: ['Side glutes'],
  adductors: ['Inner thigh'],
  quadriceps: ['Quads'],
  hamstrings: ['Hamstrings'],
  calves: ['Upper calves', 'Lower calves'],
};

/** Main muscles the database gets wrong. Empty: it has no word for the muscle, so the part above names it. */
export const MAIN_FIX: Record<string, string[]> = {
  Cable_Hip_Adduction: ['adductors'],
  Hip_Flexion_with_Band: [],
  Smith_Machine_Reverse_Calf_Raises: [],
};

/** The database's main muscle only holds still or helps here; the part above is what moves. */
export const ONLY_HELPS = ['Barbell_Incline_Shoulder_Raise', 'Dumbbell_Incline_Shoulder_Raise', 'Flat_Bench_Lying_Leg_Raise', 'Knee_Hip_Raise_On_Parallel_Bars'];

/** Steps in the database that are wrong or risky, checked against its own photos: what to find, and what to say instead. */
export const STEP_FIX: [RegExp, string][] = [
  // These two described the opposite movement, or named it.
  [/put your right foot through the band/, 'put your left foot through the band'],
  [/raise your right legs out to the side as far as you can/, 'let the band pull your left leg out to the side, then pull it back in until your feet meet'],
  [/by using the inner thighs to abduct the hip/, 'by using the inner thigh'],
  [/extending your toes as high as possible and flexing your calf/, 'pulling your toes up as high as possible and tightening your shins'],
  [/lift your legs up as you keep them extended\. Continue this movement until your legs are roughly/, 'bend your knees and lift them up. Continue this movement until your thighs are roughly'],
  [/allow the weight to hyperextend the lower back/, 'keep your lower back flat'],
  [/Allow the weight to hyperextend the lower back slightly/, 'Do not let the weight arch your lower back'],
  [/Once you reach failure/, 'After completing the set'],
  [/(movements? |Repeat )to failure/, '$1for the recommended amount of repetitions'],
  // Turning the thumbs down with a raised arm can pinch the shoulder.
  [/the hands slightly tilted forward as if pouring water in a glass/, 'your palms facing the floor'],
  [/your hand slightly tilted forward as if pouring water in a glass/, 'your palm facing the floor'],
  [/until you arm/, 'until your arm'],
  [/slightly tilt the hand as if you were pouring water/, 'keep your palms facing the floor'],
  [/ with the little finger slightly higher( while lifting and lowering the weights)[^.]*/, '$1'],
  // Knees may pass the toes; they should not fall inwards.
  [/If you performed the exercise correctly, the front of the knees? should make an imaginary[^.]*\./, 'Keep your knees pointing the same way as your toes.'],
  [/ ?If your knees? (is|are) past that imaginary line[^.]*\./, ''],
];

/** Parts best seen from behind although their muscle is shown from the front. */
export const BACK_PARTS = ['Rear delt', 'Rotator cuff', 'Back neck', 'Outer forearm'];
