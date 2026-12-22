import data from '../data/free-exercise-db.json';
import { humanise } from './content';
import { BACK_PARTS, GROUP_PARTS, MAIN_FIX, ONLY_HELPS, PARTS, STEP_FIX } from './exercise-parts';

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

// Written by us, where the database has no simple exercise for a part. No photos yet.
const OURS: Raw[] = [
  {
    id: 'Wall_Toe_Raise',
    name: 'Wall Toe Raise',
    level: 'beginner',
    equipment: 'body only',
    category: 'strength',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [
      'Stand with your back and hips against a wall and your feet hip-width apart, about one foot length in front of it. This is your starting position.',
      'Keep your knees straight but not locked, and your heels on the floor.',
      'Pull your toes and the front of your feet up towards your shins as high as you can, and breathe out.',
      'Hold for a second, then lower your feet slowly as you breathe in. Repeat for the recommended amount of repetitions.',
      'To make it easier, step closer to the wall. To make it harder, step further away.',
    ],
    images: [],
  },
];

export type Exercise = {
  slug: string;
  name: string;
  level: string;
  equipment: string;
  category: string;
  /** The dataset's muscle names, main first, for text and filters. */
  muscleNames: string[];
  /** The main ones: the dataset's own, then any whose part it is a hand-picked exercise for. */
  primaryNames: string[];
  /** Muscles the map can draw, as public.muscles ids. */
  muscles: { id: string; name: string; primary: boolean }[];
  /** The exact parts it aims at, such as "Upper chest". Empty when the muscle has no parts, such as the quads. */
  targets: string[];
  steps: string[];
  /** We changed the dataset's steps. */
  corrected: boolean;
  /** Written by us, not from the dataset. */
  ours: boolean;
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

/** The muscles on the 3D body: the dataset's names, their label, and the side that shows them best. */
const BODY: [string, string, 'front' | 'back'][] = [
  ['neck', 'Neck', 'front'],
  ['traps', 'Traps', 'back'],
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

// Parts that are simply the whole muscle, such as Quads: the muscle's own name covers them.
const wholeMuscles = new Set(BODY.map(([, label]) => label));
const labelOf = new Map(BODY.map(([muscle, label]) => [muscle, label]));
/** The gym name of a database muscle or a part: "Quads", not "Quadriceps". */
export const muscleLabel = (muscle: string) => labelOf.get(muscle) ?? humanise(muscle);

export const slugOf = (id: string) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function toExercise(raw: Raw): Exercise {
  const picked = Object.keys(PARTS).filter((p) => PARTS[p]!.includes(raw.id));
  const helps = ONLY_HELPS.includes(raw.id) ? raw.primaryMuscles : [];
  const main = [...new Set([...(helps.length ? [] : (MAIN_FIX[raw.id] ?? raw.primaryMuscles)), ...Object.keys(GROUP_PARTS).filter((m) => GROUP_PARTS[m]!.some((p) => picked.includes(p)))])];
  const r = { ...raw, primaryMuscles: main, secondaryMuscles: [...helps, ...raw.secondaryMuscles].filter((m) => !main.includes(m)) };
  const steps = r.instructions.map((s) => STEP_FIX.reduce((text, [find, say]) => text.replace(find, say), s).trim()).filter(Boolean);
  const muscles: Exercise['muscles'] = [];
  for (const [names, primary] of [[r.primaryMuscles, true], [r.secondaryMuscles, false]] as const)
    for (const n of names) {
      const m = MAP[n];
      if (m && !muscles.some((x) => x.id === m[0])) muscles.push({ id: m[0], name: m[1], primary });
    }
  return {
    slug: slugOf(r.id),
    name: r.name,
    level: r.level,
    equipment: r.equipment ?? 'body only',
    category: r.category,
    muscleNames: [...r.primaryMuscles, ...r.secondaryMuscles],
    primaryNames: r.primaryMuscles,
    muscles,
    targets: picked.filter((p) => !wholeMuscles.has(p)),
    steps,
    corrected: steps.join() !== r.instructions.map((s) => s.trim()).filter(Boolean).join(),
    ours: OURS.includes(raw),
    images: r.images.map((i) => SOURCE + i),
  };
}

let all: Exercise[] | undefined;
export function exercises(): Exercise[] {
  // 5 entries have no steps; a reference with nothing to read is dropped.
  return (all ??= [...(data as Raw[]), ...OURS].filter((r) => r.instructions.length).map(toExercise).sort((a, b) => a.name.localeCompare(b.name)));
}

export function findExercise(slug: string): Exercise | undefined {
  return exercises().find((e) => e.slug === slug);
}

export type ExerciseFilter = { q?: string; muscle?: string; equipment?: string; level?: string };

/** The hand-picked exercises for a muscle or part, best first. A muscle takes one from each of its parts in turn. */
function bestFor(muscle: string): string[] {
  const lists = PARTS[muscle] ? [PARTS[muscle]] : (GROUP_PARTS[muscle] ?? []).map((p) => PARTS[p]!);
  const longest = Math.max(0, ...lists.map((l) => l.length));
  return [...new Set(Array.from({ length: longest }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat().map(slugOf))];
}

/** Does it mainly train this muscle or part? */
const aimsAt = (e: Exercise, muscle: string) => e.primaryNames.includes(muscle) || e.targets.includes(muscle);

/** Best picks first, then the others that mainly work the muscle, then those that only help. */
function byAim(list: Exercise[], muscle: string): Exercise[] {
  const best = new Map(bestFor(muscle).map((slug, i) => [slug, i]));
  const rank = (e: Exercise) => (aimsAt(e, muscle) ? (best.get(e.slug) ?? 1000) : 2000);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

export function filterExercises(list: Exercise[], f: ExerciseFilter): Exercise[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter(
    (e) =>
      words.every((w) => e.name.toLowerCase().includes(w)) &&
      (!f.muscle || e.muscleNames.includes(f.muscle) || aimsAt(e, f.muscle)) &&
      (!f.equipment || e.equipment === f.equipment) &&
      (!f.level || e.level === f.level),
  );
  return f.muscle ? byAim(found, f.muscle) : found;
}

/** The choices each filter offers, from the data itself. */
export function filterChoices(list: Exercise[]) {
  const sorted = (xs: string[]) => [...new Set(xs)].sort();
  return {
    muscle: sorted(list.flatMap((e) => [...e.muscleNames, ...e.targets])).sort((a, b) => a.localeCompare(b)),
    equipment: sorted(list.map((e) => e.equipment)),
    level: ['beginner', 'intermediate', 'expert'],
  };
}

export type ExerciseCard = { slug: string; name: string; note: string; image: string | undefined; main: string[]; also: string[] };
export type MusclePart = { side: 'front' | 'back'; mainCount: number; top: ExerciseCard[] };
export type MuscleGroup = MusclePart & {
  muscle: string;
  label: string;
  /** The names of its parts, when it has any of its own. */
  parts: string[];
  /** As many as the exercise list shows for this muscle, helpers included. */
  allCount: number;
  /** Exercises that mainly work something else and train this too. The data has these for whole muscles only. */
  helpers: { slug: string; name: string }[];
};

const card = (e: Exercise): ExerciseCard => ({
  slug: e.slug,
  name: e.name,
  note: `${humanise(e.level)} · ${humanise(e.equipment)}`,
  image: e.images[0],
  main: mainTargets(e),
  also: alsoWorks(e),
});

function helpersOf(list: Exercise[], muscle: string) {
  // Only exercises that are a pick for some muscle, so nothing obscure, and those with a lesson first.
  const picks = new Set(Object.values(PARTS).flat().map(slugOf));
  return list
    .filter((e) => picks.has(e.slug) && e.muscleNames.includes(muscle) && !aimsAt(e, muscle))
    .sort((a, b) => Number(!lessonFor(a.slug)) - Number(!lessonFor(b.slug)))
    .slice(0, 6)
    .map(({ slug, name }) => ({ slug, name }));
}

/** Each muscle on the 3D body with up to six hand-picked exercises. */
export function muscleGroups(list: Exercise[]): MuscleGroup[] {
  return BODY.map(([muscle, label, side]) => {
    const found = filterExercises(list, { muscle });
    const picks = new Set(bestFor(muscle));
    const main = found.filter((e) => aimsAt(e, muscle));
    const parts = (GROUP_PARTS[muscle] ?? []).filter((p) => !wholeMuscles.has(p));
    return { muscle, label, parts, side, mainCount: main.length, allCount: found.length, top: main.filter((e) => picks.has(e.slug)).slice(0, 6).map(card), helpers: helpersOf(list, muscle) };
  });
}

/** Each named part, such as "Upper chest", with the exercises that aim at it. */
export function muscleParts(list: Exercise[]): Record<string, MusclePart> {
  const bySlug = new Map(list.map((e) => [e.slug, e]));
  return Object.fromEntries(
    Object.entries(PARTS)
      .filter(([name]) => !wholeMuscles.has(name))
      .map(([name, ids]) => {
        const muscle = Object.keys(GROUP_PARTS).find((m) => GROUP_PARTS[m]!.includes(name));
        const main = ids.flatMap((id) => bySlug.get(slugOf(id)) ?? []);
        const side = BACK_PARTS.includes(name) ? 'back' : (BODY.find(([m]) => m === muscle)?.[2] ?? 'front');
        return [name, { side, mainCount: main.length, top: main.slice(0, 6).map(card) }];
      }),
  );
}

/** What it mainly trains, for people: the exact parts of its main muscle ("Upper chest"), else the muscle, then any other part it is a pick for. */
export function mainTargets(e: Exercise): string[] {
  const main = e.primaryNames.flatMap((m) => {
    const parts = e.targets.filter((t) => GROUP_PARTS[m]?.includes(t));
    return parts.length ? parts : [muscleLabel(m)];
  });
  return [...new Set([...main, ...e.targets])];
}

/** The muscles it only helps. */
export function alsoWorks(e: Exercise): string[] {
  return e.muscleNames.filter((m) => !e.primaryNames.includes(m)).map(muscleLabel);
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
