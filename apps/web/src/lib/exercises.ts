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
      'Hold for a second, then lower your feet slowly as you breathe in. Start with 2 sets of 10 to 15.',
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

/** The muscles on the 3D body, for links to the exercise list. */
export const bodyMuscles = BODY.map(([muscle, label]) => ({ muscle, label }));

// Words people add that name no exercise: "chest workout", "exercises for legs".
const FILLER = new Set('a an and at best excercise excercises exercise exercises for good in muscle muscles my of on routine routines the to training with workout workouts'.split(' '));
// Everyday names for more than one muscle, or for a muscle the data calls something else.
const COMMON = new Map<string, string[]>([
  ['back', ['lats', 'middle back', 'lower back', 'traps']],
  ['legs', ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']],
  ['leg', ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']],
  ['arms', ['biceps', 'triceps', 'forearms']],
  ['arm', ['biceps', 'triceps', 'forearms']],
  ['abs', ['abdominals']],
  ['core', ['abdominals']],
  ['pecs', ['chest']],
  ['delts', ['shoulders']],
  ['shoulder', ['shoulders']],
]);

/** The words of a search that can match something. "muscles" alone leaves none. */
export function searchWords(q: string): string[] {
  return q.toLowerCase().split(/\s+/).filter((w) => w && !FILLER.has(w));
}

/** The muscles or parts a whole search names, such as "chest", "quads" or "upper chest". */
function musclesNamed(text: string): string[] {
  const one = BODY.find(([muscle, label]) => muscle === text || label.toLowerCase() === text)?.[0] ?? Object.keys(PARTS).find((p) => p.toLowerCase() === text);
  return COMMON.get(text) ?? (one ? [one] : []);
}

// Everyday Hindi names, in both scripts, for movements and muscles this list has. A name maps to a search, never to a claim
// that two movements are the same: a dand moves in an arc and a baithak lifts the heels, so those are marked close.
const HINDI = new Map(
  (
    [
      ['push up', true, 'dand, dands, dand lagana, hindu push up, hindu push ups, hindu pushup, hindu pushups, दंड, दण्ड'],
      ['bodyweight squat', true, 'baithak, baithaks, uthak baithak, uthak bethak, bethak, hindu squat, hindu squats, बैठक, उठक बैठक'],
      ['rope jumping', false, 'rassi, rassi kudna, rassi koodna, skipping rope, रस्सी, रस्सी कूदना'],
      ['chest', false, 'chhati, chati, chaati, seena, छाती, सीना'],
      ['back', false, 'peeth, pith, पीठ'],
      ['shoulders', false, 'kandha, kandhe, कंधा, कंधे'],
      ['legs', false, 'pair, tang, taang, पैर, टांग'],
      ['abs', false, 'pet, पेट'],
      ['biceps', false, 'dola, dole, dolle, डोले'],
      ['glutes', false, 'kulha, kulhe, कूल्हे'],
    ] as const
  ).flatMap(([q, close, names]) => names.split(', ').map((name) => [name, { q, close }] as const)),
);

/** What to search for when the whole search is a Hindi name we know. `close`: the nearest movement here, not the same one. */
export function hindiFor(q: string): { q: string; close: boolean } | null {
  return HINDI.get(searchWords(q).join(' ')) ?? null;
}

/** "dumbbells" also means "dumbbell". Muscle names stay whole ("lats" is not "lat", as in "flat"), and so do short words ("rows"). */
const singular = (word: string) => (word.length > 4 && /[^s]s$/.test(word) && !musclesNamed(word).length ? word.slice(0, -1) : word);

const inName = (e: Exercise, word: string) => e.name.toLowerCase().includes(word);
/** A word matches the name, the equipment, or a muscle the exercise mainly trains. */
const wordFits = (e: Exercise, word: string) =>
  inName(e, word) ||
  e.equipment.includes(word) ||
  (word === 'bodyweight' && e.equipment === 'body only') ||
  [...e.primaryNames, ...e.primaryNames.map(muscleLabel), ...e.targets].some((m) => m.toLowerCase().includes(word)) ||
  (COMMON.get(word) ?? []).some((m) => e.primaryNames.includes(m));

/** One letter added, missing, changed or swapped with the next. */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y);
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2));
}

/**
 * A better spelling for a search that found nothing: "dumbell press" -> "dumbbell press", "dumbells" -> "dumbbell".
 * Null when there is none that finds an exercise. Call it only then, so a word we do not know is never "corrected" away.
 */
export function suggestQuery(list: Exercise[], q: string): string | null {
  const words = searchWords(q);
  const known = [...new Set(list.flatMap((e) => [e.name, e.equipment, ...e.primaryNames, ...e.targets].join(' ').toLowerCase().split(/[^a-z]+/)))].filter((w) => w.length >= 4);
  const fixed = words.map((w) => {
    const forms = w.length > 3 && w.endsWith('s') ? [w, w.slice(0, -1)] : [w];
    const as = forms.find((f) => list.some((e) => wordFits(e, f)));
    // The singular first, because it finds more. Short words have too many neighbours to guess.
    return as ?? [...forms].reverse().filter((f) => f.length >= 5).flatMap((f) => known.filter((k) => oneEdit(f, k)))[0] ?? w;
  });
  const better = fixed.join(' ');
  return better && better !== words.join(' ') && filterExercises(list, { q: better }).length ? better : null;
}

export function filterExercises(list: Exercise[], f: ExerciseFilter): Exercise[] {
  const typed = searchWords(f.q ?? '');
  // "Upper chest" is one thing, not two words that could match apart.
  const named = musclesNamed(typed.join(' '));
  const words = typed.map(singular);
  const found = list.filter(
    (e) =>
      (words.every((w) => wordFits(e, w)) || named.some((m) => aimsAt(e, m))) &&
      (!f.muscle || e.muscleNames.includes(f.muscle) || aimsAt(e, f.muscle)) &&
      (!f.equipment || e.equipment === f.equipment) &&
      (!f.level || e.level === f.level),
  );
  if (f.muscle) return byAim(found, f.muscle);
  if (named.length) {
    const best = named.map((m) => new Map(bestFor(m).map((slug, i) => [slug, i])));
    const rank = (e: Exercise) => Math.min(...named.map((m, i) => (aimsAt(e, m) ? (best[i]!.get(e.slug) ?? 1000) : 2000)));
    const ranks = new Map(found.map((e) => [e, rank(e)]));
    return [...found].sort((a, b) => ranks.get(a)! - ranks.get(b)!);
  }
  // The exercise with exactly this name first ("Pushups" for "push up"), then names that hold it, then its equipment or muscle.
  const bare = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
  const place = (e: Exercise) => (bare(e.name) === bare(words.join('')) ? 0 : words.every((w) => inName(e, w)) ? 1 : 2);
  return words.length ? [...found].sort((a, b) => place(a) - place(b)) : found;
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
