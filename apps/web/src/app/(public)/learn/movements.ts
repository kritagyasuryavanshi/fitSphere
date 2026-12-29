// The six Explore demos. Each has /explore/<id>.mp4 and /explore/<id>.jpg. They are AI illustrations and nobody has
// reviewed them, so the screens always say so. Muscle ids are the ones components/muscle-map.tsx knows.

export type GroupName = 'Chest' | 'Legs' | 'Arms' | 'Glutes' | 'Shoulders';

export type Movement = {
  id: string;
  name: string;
  group: GroupName;
  equipment: string;
  /** The main muscle first. */
  muscles: { id: string; name: string; primary: boolean }[];
  /** Seconds into the clip, and what to do there. */
  cues: { at: number; text: string }[];
  /** Other words people search with. */
  words: string;
  note?: string;
};

const main = (id: string, name: string) => ({ id, name, primary: true });
const also = (id: string, name: string) => ({ id, name, primary: false });

export const movements: Movement[] = [
  {
    id: 'c06',
    name: 'Push-up',
    group: 'Chest',
    equipment: 'No equipment',
    muscles: [main('chest', 'Chest'), also('triceps', 'Triceps'), also('front_shoulders', 'Shoulders')],
    cues: [
      { at: 0.1, text: 'Hands under shoulders' },
      { at: 3.1, text: 'Lower your body together' },
      { at: 6.45, text: 'Press the floor away' },
    ],
    words: 'pushup press up pressup pecs arms bodyweight home floor',
  },
  {
    id: 'q07',
    name: 'Goblet squat',
    group: 'Legs',
    equipment: 'Dumbbell',
    muscles: [main('quads', 'Quads'), also('glutes', 'Glutes')],
    cues: [
      { at: 0.1, text: 'Hold the weight close' },
      { at: 2.58, text: 'Bend hips and knees' },
      { at: 5, text: 'Return to standing' },
    ],
    words: 'thighs quadriceps knees lower body dumbell db weights bum',
    note: 'The way up in this clip is the way down played in reverse.',
  },
  {
    id: 'b01',
    name: 'Barbell curl',
    group: 'Arms',
    equipment: 'Barbell',
    muscles: [main('biceps', 'Biceps'), also('forearms', 'Forearms')],
    cues: [
      { at: 0.2, text: 'Arms by your sides' },
      { at: 3.9, text: 'Bend your elbows' },
      { at: 7.6, text: 'Lower with control' },
    ],
    words: 'bicep guns pull weights gym',
  },
  {
    id: 'g04',
    name: 'Glute bridge',
    group: 'Glutes',
    equipment: 'No equipment',
    muscles: [main('glutes', 'Glutes'), also('hamstrings', 'Hamstrings')],
    cues: [
      { at: 0.2, text: 'Feet flat' },
      { at: 3.2, text: 'Lift your hips' },
      { at: 6.3, text: 'Lower gently' },
    ],
    words: 'bum butt booty hip raise thrust legs lower body bodyweight home floor',
  },
  {
    id: 's02',
    name: 'Lateral raise',
    group: 'Shoulders',
    equipment: 'Dumbbells',
    muscles: [main('side_shoulders', 'Shoulders'), also('upper_back', 'Upper back')],
    cues: [
      { at: 0.2, text: 'Weights at your sides' },
      { at: 3.9, text: 'Lift out to the sides' },
      { at: 6.65, text: 'Lower slowly' },
    ],
    words: 'side delts deltoids traps dumbell db weights',
  },
  {
    id: 'c01',
    name: 'Dumbbell bench press',
    group: 'Chest',
    equipment: 'Dumbbells',
    muscles: [main('chest', 'Chest'), also('triceps', 'Triceps'), also('front_shoulders', 'Shoulders')],
    cues: [
      { at: 0.2, text: 'Weights by chest' },
      { at: 3, text: 'Press up' },
      { at: 7.35, text: 'Lower with control' },
    ],
    words: 'pecs arms dumbell db weights gym',
  },
];

export const heroMovement = movements[0]!;

export const movementById = (id: string) => movements.find((m) => m.id === id);

/** One muscle from the exercise catalogue. `muscle` and `parts` are exact values for /exercises?muscle=. */
export type MuscleOption = {
  muscle: string;
  label: string;
  parts: string[];
  /** 0 when the catalogue gives no count for this name. */
  allCount: number;
};

/** Trims the catalogue groups for the browser and makes sure every muscle filter value has a link somewhere. */
export function muscleOptions(groups: MuscleOption[], choices: string[]): MuscleOption[] {
  const options = groups.map(({ muscle, label, parts, allCount }) => ({ muscle, label, parts: [...parts], allCount }));
  const linked = new Set(options.flatMap((o) => [o.muscle, ...o.parts]));
  for (const name of choices) {
    if (linked.has(name)) continue;
    const lower = name.toLowerCase();
    const owner = options.find((o) => lower === o.muscle.toLowerCase() || lower === o.label.toLowerCase());
    if (owner) owner.parts.push(name);
    else options.push({ muscle: name, label: name, parts: [], allCount: 0 });
  }
  return options;
}

/** How the muscle list is grouped on screen. Any other name goes under "More names". */
export const regions: [title: string, muscles: string[]][] = [
  ['Upper body', ['neck', 'traps', 'shoulders', 'chest', 'middle back', 'lats']],
  ['Arms', ['biceps', 'triceps', 'forearms']],
  ['Core', ['abdominals', 'lower back']],
  ['Hips and legs', ['glutes', 'abductors', 'adductors', 'quadriceps', 'hamstrings', 'calves']],
];

/** The demos that mainly work each muscle. */
export const demoIds: Record<string, string[]> = {
  chest: ['c06', 'c01'],
  quadriceps: ['q07'],
  biceps: ['b01'],
  glutes: ['g04'],
  shoulders: ['s02'],
};

/** Body art ids to colour. Neck, middle back, outer hip and inner thigh have no art of their own, so they get a dashed marker. */
export const art: Record<string, string[]> = {
  traps: ['upper_back'],
  shoulders: ['front_shoulders', 'rear_shoulders'],
  chest: ['chest'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  forearms: ['forearms'],
  abdominals: ['abs', 'obliques'],
  lats: ['lats'],
  'lower back': ['lower_back'],
  glutes: ['glutes'],
  quadriceps: ['quads'],
  hamstrings: ['hamstrings'],
  calves: ['calves'],
};

type Zone = [muscle: string, left: number, top: number, width: number, height: number];

/** Tap areas over the body art, in percent of its 628 by 1225 box. */
export const zones: Record<'front' | 'back', Zone[]> = {
  front: [
    ['neck', 40, 10, 20, 5],
    ['shoulders', 10, 13, 23, 11],
    ['shoulders', 67, 13, 23, 11],
    ['chest', 34, 15, 32, 12],
    ['biceps', 12, 24, 20, 9],
    ['biceps', 68, 24, 20, 9],
    ['forearms', 3, 33, 26, 15],
    ['forearms', 71, 33, 26, 15],
    ['abdominals', 34, 27, 32, 15],
    ['quadriceps', 24, 43, 17, 23],
    ['quadriceps', 59, 43, 17, 23],
    ['adductors', 41, 46, 18, 13],
    ['calves', 26, 68, 48, 20],
  ],
  back: [
    ['traps', 34, 11, 32, 8],
    ['shoulders', 10, 13, 23, 11],
    ['shoulders', 67, 13, 23, 11],
    ['middle back', 34, 19, 32, 7],
    ['triceps', 12, 24, 17, 9],
    ['triceps', 71, 24, 17, 9],
    ['lats', 29, 26, 21, 7],
    ['lats', 50, 26, 21, 7],
    ['forearms', 3, 33, 20, 15],
    ['forearms', 77, 33, 20, 15],
    ['lower back', 35, 33, 30, 6],
    ['abductors', 23, 38, 11, 11],
    ['abductors', 66, 38, 11, 11],
    ['glutes', 34, 39, 32, 11],
    ['hamstrings', 26, 50, 48, 18],
    ['calves', 26, 68, 48, 20],
  ],
};

const filler = new Set(['a', 'and', 'for', 'the', 'with', 'my', 'exercise', 'exercises', 'workout', 'workouts']);
const split = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Demos where every typed word, with or without a final "s", matches the name, area, muscles, equipment or synonyms. */
export function searchMovements(query: string): Movement[] {
  const typed = split(query).filter((w) => !filler.has(w));
  if (!typed.length) return [];
  return movements.filter((m) => {
    const known = split([m.name, m.group, m.equipment, m.words, ...m.muscles.map((x) => x.name)].join(' '));
    return typed.every((w) => {
      const single = w.replace(/s$/, '');
      // Short words like "ups" must match the singular exactly, so "bus" does not find "bum".
      return known.some((k) => k === single || k.startsWith(w.length > 3 ? single : w));
    });
  });
}
