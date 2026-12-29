import { prescriptionError, type Numbers, type PrescriptionType } from './program-draft';
import { isLoad } from './session-player';
import { isPlace, type Place } from './starter';

// Workouts done outside a program: one reviewed session picked in Workout Now, or the athlete's own.
// The database logs only sessions a program schedules, so these live in this browser, under the athlete's id.
// Every change names the workout, exercise or set it is for and is applied to the newest saved copy. So a second tab
// adds to the first one's work, and a late tap on a finished workout does nothing.

export type SetDone = { id: string; reps: number; loadKg: number | null };
export type Entry = {
  id: string;
  title: string;
  kind: PrescriptionType;
  plan: Numbers;
  cue: string;
  /** The reviewed lesson, for a reviewed session. Null for the athlete's own exercise. */
  itemId: string | null;
  href: string | null;
  swappedFrom: string | null;
  sets: SetDone[];
  roundsDone: number;
};
export type Workout = {
  id: string;
  title: string;
  source: 'own' | 'reviewed';
  place: Place | null;
  startedAt: number;
  finishedAt: number | null;
  entries: Entry[];
};
export type Store = { draft: Workout | null; history: Workout[] };
export type Swap = { itemId: string; title: string; href: string };
/** What a new entry starts from. */
export type EntryPlan = Pick<Entry, 'title' | 'kind' | 'plan' | 'cue' | 'itemId' | 'href'>;

export const emptyStore: Store = { draft: null, history: [] };
const MAX_HISTORY = 50;
const MAX_ENTRIES = 30;
const MAX_SETS = 20;

export const newEntry = (id: string, p: EntryPlan): Entry => ({ ...p, id, swappedFrom: null, sets: [], roundsDone: 0 });

/** Starts a workout only when none is open, so an interrupted one is never overwritten. */
export const start = (s: Store, w: Omit<Workout, 'finishedAt'>): Store => (s.draft ? s : { ...s, draft: { ...w, finishedAt: null } });

function editDraft(s: Store, workout: string, change: (w: Workout) => Workout): Store {
  if (s.draft?.id !== workout) return s;
  const draft = change(s.draft);
  return draft === s.draft ? s : { ...s, draft };
}

function editEntry(s: Store, workout: string, entry: string, change: (e: Entry) => Entry): Store {
  return editDraft(s, workout, (w) => {
    const old = w.entries.find((e) => e.id === entry);
    const next = old && change(old);
    return next && next !== old ? { ...w, entries: w.entries.map((e) => (e === old ? next : e)) } : w;
  });
}

export const addEntry = (s: Store, workout: string, entry: Entry): Store =>
  editDraft(s, workout, (w) => (w.entries.length >= MAX_ENTRIES || w.entries.some((e) => e.id === entry.id) ? w : { ...w, entries: [...w.entries, entry] }));

const isSet = (x: SetDone) => Number.isInteger(x.reps) && x.reps >= 0 && x.reps <= 200 && (x.loadKg === null || isLoad(x.loadKg));

/** The same set id twice is one set. */
export const addSet = (s: Store, workout: string, entry: string, set: SetDone): Store =>
  editEntry(s, workout, entry, (e) => (e.kind !== 'sets' || !isSet(set) || e.sets.length >= MAX_SETS || e.sets.some((x) => x.id === set.id) ? e : { ...e, sets: [...e.sets, set] }));

export const removeSet = (s: Store, workout: string, entry: string, set: string): Store =>
  editEntry(s, workout, entry, (e) => (e.sets.some((x) => x.id === set) ? { ...e, sets: e.sets.filter((x) => x.id !== set) } : e));

/** Rounds planned; a timed block counts as one. */
export const roundsOf = (e: Entry) => (e.kind === 'rounds' ? Number(e.plan.rounds) : 1);
export const setRounds = (s: Store, workout: string, entry: string, rounds: number): Store =>
  editEntry(s, workout, entry, (e) => (e.kind === 'sets' || !Number.isInteger(rounds) || rounds < 0 || rounds > roundsOf(e) || rounds === e.roundsDone ? e : { ...e, roundsDone: rounds }));

/** The set the one-thumb button logs: the last one again, or the planned one first. */
export function nextSet(e: Entry): { reps: number; loadKg: number | null } {
  const last = e.sets.at(-1);
  return last ? { reps: last.reps, loadKg: last.loadKg } : { reps: Number(e.plan.reps), loadKg: e.plan.load_kg ?? null };
}

/**
 * The reviewed alternatives this athlete can use now. Only in a full gym: reviewed lessons do not all record their
 * equipment, so elsewhere we cannot tell that a swap is possible. Never after a set, which would then be for the wrong lift.
 */
export function swapsFor(w: Workout, e: Entry, reviewed: Record<string, Swap[]>): Swap[] {
  if (w.source !== 'reviewed' || w.place !== 'full_gym' || e.kind !== 'sets' || !e.itemId || e.sets.length) return [];
  const options = Object.hasOwn(reviewed, e.itemId) ? reviewed[e.itemId]! : [];
  return options.filter((o) => !w.entries.some((x) => x.itemId === o.itemId));
}

/** Same sets and reps. The load and the cue were for the other exercise, so they go. */
export const swap = (s: Store, workout: string, entry: string, to: Swap): Store =>
  editEntry(s, workout, entry, (e) =>
    e.sets.length ? e : { ...e, ...to, cue: '', swappedFrom: e.swappedFrom ?? e.title, plan: { ...e.plan, load_kg: null, load_pct: null } },
  );

export const isDone = (e: Entry) => (e.kind === 'sets' ? e.sets.length >= Number(e.plan.sets) : e.roundsDone >= roundsOf(e));
/** Where a workout in the history came from, in words. */
export const sourceOf = (w: Pick<Workout, 'source'>) => (w.source === 'own' ? 'Your own' : 'Reviewed session');
export const hasWork = (w: Workout) => w.entries.some((e) => e.sets.length || e.roundsDone);

/** Moves the open workout to the history, once. A workout with nothing logged stays open. */
export function finish(s: Store, workout: string, now: number): Store {
  if (s.draft?.id !== workout || !hasWork(s.draft)) return s;
  return { draft: null, history: [{ ...s.draft, finishedAt: now }, ...s.history.filter((w) => w.id !== workout)].slice(0, MAX_HISTORY) };
}

const indiaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
/** Finished workouts from `from` to `to`, India calendar dates, the same days as the plan on Today. */
export const finishedBetween = (history: Workout[], from: string, to: string): Workout[] =>
  history.filter((w) => {
    const day = w.finishedAt === null ? '' : indiaDay.format(w.finishedAt);
    return day >= from && day <= to;
  });

export const discard =(s: Store, workout: string): Store => (s.draft?.id === workout ? { ...s, draft: null } : s);

/** A finished workout to do again. An own exercise aims at what was done last time; a reviewed one keeps its plan. */
export function again(w: Workout, now: number, id: () => string): Omit<Workout, 'finishedAt'> {
  return {
    id: id(),
    title: w.title,
    source: w.source,
    place: w.place,
    startedAt: now,
    entries: w.entries.map((e) => {
      const last = e.sets.at(-1);
      const plan = w.source === 'own' && last ? { ...e.plan, sets: e.sets.length, reps: Math.max(1, last.reps), load_kg: last.loadKg } : e.plan;
      return { ...e, id: id(), plan, sets: [], roundsDone: 0 };
    }),
  };
}

// Reading the saved copy back. Anything unexpected makes the whole copy unreadable: null, never a guess.
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isText = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const isId = (v: unknown) => isText(v, 64) && v !== '';
// Our own paths only, so a changed copy cannot put another link on the page.
const isHref = (v: unknown) => v === null || (typeof v === 'string' && /^\/learn\/[a-z0-9_-]+\/[a-z0-9-]+$/.test(v));

function isEntry(v: unknown): v is Entry {
  if (!isObject(v) || !isObject(v.plan) || !Array.isArray(v.sets)) return false;
  if (!isId(v.id) || !isText(v.title, 120) || !isText(v.cue, 1000) || !isHref(v.href)) return false;
  if (!(v.itemId === null || isId(v.itemId)) || !(v.swappedFrom === null || isText(v.swappedFrom, 120))) return false;
  if (v.kind !== 'sets' && v.kind !== 'rounds' && v.kind !== 'time') return false;
  if (prescriptionError({ ...(v.plan as Numbers), type: v.kind })) return false;
  if (v.sets.length > MAX_SETS || !v.sets.every((x) => isObject(x) && isId(x.id) && isSet(x as SetDone))) return false;
  return Number.isInteger(v.roundsDone) && (v.roundsDone as number) >= 0 && (v.roundsDone as number) <= 30;
}

function isWorkout(v: unknown): v is Workout {
  return (
    isObject(v) &&
    isId(v.id) &&
    isText(v.title, 120) &&
    (v.source === 'own' || v.source === 'reviewed') &&
    (v.place === null || isPlace(v.place)) &&
    Number.isFinite(v.startedAt) &&
    (v.finishedAt === null || Number.isFinite(v.finishedAt)) &&
    Array.isArray(v.entries) &&
    v.entries.length <= MAX_ENTRIES &&
    v.entries.every(isEntry)
  );
}

export function parseStore(raw: string | null): Store | null {
  if (raw === null) return emptyStore;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isObject(v) || v.v !== 1 || !Array.isArray(v.history) || !v.history.every(isWorkout)) return null;
    return v.draft === null || isWorkout(v.draft) ? { draft: v.draft, history: v.history } : null;
  } catch {
    return null;
  }
}

export const serializeStore = (s: Store) => JSON.stringify({ v: 1, ...s });
export const storeKey = (userId: string) => `fitsphere.train.${userId}`;
