import data from '../data/free-exercise-db.json';
import { humanise } from './content';

// The Reference tier: 880 exercises from free-exercise-db (Unlicense, public domain), not coach-reviewed.
// Pages label them "Reference", and the AI guide never cites them (it reads content_items only).
// shortcut: a static file, read-only; move it to a table when people save or log reference exercises, or coaches edit them.

// Pinned to one commit, so the photos cannot change under us.
const SOURCE = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@1932bd844ae839ec2d9bcdc95be43f49636ee0d4/exercises/';

type Raw = {
  id: string;
  name: string;
  level: string;
  equipment: string | null;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  images: string[];
};

export type Exercise = {
  slug: string;
  name: string;
  level: string;
  equipment: string;
  category: string;
  /** The dataset's muscle names, main first, for text and filters. */
  muscleNames: string[];
  primaryNames: string[];
  /** Muscles the map can draw, as public.muscles ids. */
  muscles: { id: string; name: string; primary: boolean }[];
  /** Muscles the map art has no part for, such as adductors, shown as text. */
  unmapped: string[];
  steps: string[];
  images: string[];
};

// Dataset muscle -> public.muscles id. Adductors, abductors and neck have no part in the map art.
const MAP: Record<string, [string, string]> = {
  abdominals: ['abs', 'Abs'],
  biceps: ['biceps', 'Biceps'],
  calves: ['calves', 'Calves'],
  chest: ['chest', 'Chest'],
  forearms: ['forearms', 'Forearms'],
  glutes: ['glutes', 'Glutes'],
  hamstrings: ['hamstrings', 'Hamstrings'],
  lats: ['lats', 'Lats'],
  'lower back': ['lower_back', 'Lower back'],
  'middle back': ['upper_back', 'Upper back'],
  traps: ['upper_back', 'Upper back'],
  quadriceps: ['quads', 'Quads'],
  shoulders: ['side_shoulders', 'Shoulders'],
  triceps: ['triceps', 'Triceps'],
};

export function toExercise(r: Raw): Exercise {
  const muscles: Exercise['muscles'] = [];
  for (const [names, primary] of [[r.primaryMuscles, true], [r.secondaryMuscles, false]] as const)
    for (const n of names) {
      const m = MAP[n];
      if (m && !muscles.some((x) => x.id === m[0])) muscles.push({ id: m[0], name: m[1], primary });
    }
  return {
    slug: r.id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name: r.name,
    level: r.level,
    equipment: r.equipment ?? 'body only',
    category: r.category,
    muscleNames: [...r.primaryMuscles, ...r.secondaryMuscles],
    primaryNames: r.primaryMuscles,
    muscles,
    unmapped: [...r.primaryMuscles, ...r.secondaryMuscles].filter((n) => !MAP[n]),
    steps: r.instructions,
    images: r.images.map((i) => SOURCE + i),
  };
}

let all: Exercise[] | undefined;
export function exercises(): Exercise[] {
  // 5 entries have no steps; a reference with nothing to read is dropped.
  return (all ??= (data as Raw[]).filter((r) => r.instructions.length).map(toExercise).sort((a, b) => a.name.localeCompare(b.name)));
}

export function findExercise(slug: string): Exercise | undefined {
  return exercises().find((e) => e.slug === slug);
}

export type ExerciseFilter = { q?: string; muscle?: string; equipment?: string; level?: string };

export function filterExercises(list: Exercise[], f: ExerciseFilter): Exercise[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(
    (e) =>
      words.every((w) => e.name.toLowerCase().includes(w)) &&
      (!f.muscle || e.muscleNames.includes(f.muscle)) &&
      (!f.equipment || e.equipment === f.equipment) &&
      (!f.level || e.level === f.level),
  );
}

/** The choices each filter offers, from the data itself. */
export function filterChoices(list: Exercise[]) {
  const sorted = (xs: string[]) => [...new Set(xs)].sort();
  return {
    muscle: sorted(list.flatMap((e) => e.muscleNames)),
    equipment: sorted(list.map((e) => e.equipment)),
    level: ['beginner', 'intermediate', 'expert'],
  };
}

/** The muscles on the 3D body: the dataset's names, their label, and the side that shows them best. */
const BODY: [string, string, 'front' | 'back'][] = [
  ['neck', 'Neck', 'front'],
  ['traps', 'Upper traps', 'back'],
  ['shoulders', 'Shoulders', 'front'],
  ['chest', 'Chest', 'front'],
  ['biceps', 'Biceps', 'front'],
  ['triceps', 'Triceps', 'back'],
  ['forearms', 'Forearms', 'front'],
  ['abdominals', 'Abs and obliques', 'front'],
  ['middle back', 'Middle back', 'back'],
  ['lats', 'Lats', 'back'],
  ['lower back', 'Lower back', 'back'],
  ['glutes', 'Glutes', 'back'],
  ['abductors', 'Outer hip', 'back'],
  ['adductors', 'Inner thigh', 'front'],
  ['quadriceps', 'Quads', 'front'],
  ['hamstrings', 'Hamstrings', 'back'],
  ['calves', 'Calves', 'back'],
];

export type MuscleGroup = {
  muscle: string;
  label: string;
  side: 'front' | 'back';
  mainCount: number;
  /** As many as the exercise list shows for this muscle, helpers included. */
  allCount: number;
  top: { slug: string; name: string; note: string; image: string | undefined }[];
};

/** Each muscle with six exercises that mainly work it: those with a FitSphere lesson first, then strength work, then the easiest. */
export function muscleGroups(list: Exercise[]): MuscleGroup[] {
  const levels = ['beginner', 'intermediate', 'expert'];
  const rank = (e: Exercise) => (lessonFor(e.slug) ? 0 : 10) + (e.category === 'strength' ? 0 : 5) + levels.indexOf(e.level);
  return BODY.map(([muscle, label, side]) => {
    const main = list.filter((e) => e.primaryNames.includes(muscle)).sort((a, b) => rank(a) - rank(b));
    return {
      muscle,
      label,
      side,
      mainCount: main.length,
      allCount: filterExercises(list, { muscle }).length,
      top: main.slice(0, 6).map((e) => ({ slug: e.slug, name: e.name, note: `${humanise(e.level)} · ${humanise(e.equipment)}`, image: e.images[0] })),
    };
  });
}

// Reference exercises that have a full FitSphere lesson. Close variations count, such as the barbell glute bridge.
// A Learn slug that is unpublished just 404s; the e2e test checks a sample of these links.
const lessons: Record<string, string> = {
  'barbell-squat': 'gym/back-squat',
  'barbell-bench-press-medium-grip': 'gym/barbell-bench-press',
  'bent-over-barbell-row': 'gym/barbell-row',
  'cable-crossover': 'gym/cable-fly',
  'flat-bench-cable-flyes': 'gym/cable-fly',
  'dumbbell-bench-press': 'gym/dumbbell-bench-press',
  'dumbbell-bicep-curl': 'gym/dumbbell-curl',
  'incline-dumbbell-press': 'gym/incline-dumbbell-press',
  'wide-grip-lat-pulldown': 'gym/lat-pulldown',
  'standing-military-press': 'gym/overhead-press',
  'barbell-shoulder-press': 'gym/overhead-press',
  pushups: 'gym/push-up',
  'romanian-deadlift': 'gym/romanian-deadlift',
  'barbell-deadlift': 'sc/barbell-deadlift',
  'dead-bug': 'sc/dead-bug',
  'one-arm-dumbbell-row': 'sc/dumbbell-row',
  'barbell-glute-bridge': 'sc/glute-bridge',
  'goblet-squat': 'sc/goblet-squat',
  'pallof-press': 'sc/pallof-press',
  plank: 'sc/plank-variations',
  'dumbbell-rear-lunge': 'sc/reverse-lunge',
  'battling-ropes': 'sc/battle-rope-intervals',
};

/** The Learn lesson for a reference exercise, if FitSphere has one. */
export function lessonFor(slug: string): string | undefined {
  return lessons[slug] ? `/learn/${lessons[slug]}` : undefined;
}

export function lessonSlugs(): string[] {
  return Object.keys(lessons);
}
