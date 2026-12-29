import { isIsoDate, isLoad, parseLoad } from './session-player';

// One planned session, for both of its views. The database holds the saved sets. This holds what it cannot know yet:
// sets not sent, numbers typed but not logged, and the place in the session. One copy per athlete, in this browser.

/** rpe is null when the athlete did not say how hard it was. It is never guessed. */
export type SetRow = { setNo: number; reps: number; loadKg: number | null; rpe: number | null };
export type Rows = Record<number, SetRow[]>;
export type SetValues = Omit<SetRow, 'setNo'>;
/** A set to save, or null to take it back. Both can be sent twice with the same result. */
export type Op = { id: string; session: string; date: string; position: number; setNo: number; set: SetValues | null; /** What this phone knew was saved for the set; null is nothing. */ seen: (SetValues | null)[]; /** Why it was refused; empty while it waits. */ error: string; /** The other numbers saved for the set, when that is why. */ theirs?: SetValues | null };
/** load: null is bodyweight, and '' is a question still open. */
export type SetText = { reps: string; load: string | null };
export type Typed = Partial<SetText> & { rpe?: number | null };
export type Place = { session: string; date: string; at: number; skipped: number[]; /** Fewer or more sets than planned, by position. */ sets: Record<number, number>; /** By "position.set". */ typed: Record<string, Typed>; /** The set logged last, as "position.set", for the rest screen. */ last?: string };
export type Saved = { view: 'one' | 'log'; place: Place | null; unsent: Op[] };

export const emptySaved: Saved = { view: 'one', place: null, unsent: [] };
export const MAX_SETS = 20;
export const typedKey = (position: number, setNo: number) => `${position}.${setNo}`;

export const unsentFor = (ops: Op[], session: string, date: string) => ops.filter((o) => o.session === session && o.date === date);

export function applyOps(saved: Rows, ops: Op[], session: string, date: string): Rows {
  const rows = { ...saved };
  for (const { position, setNo, set } of unsentFor(ops, session, date)) {
    const others = (rows[position] ?? []).filter((r) => r.setNo !== setNo);
    rows[position] = set ? [...others, { setNo, ...set }].sort((a, b) => a.setNo - b.setNo) : others;
  }
  return rows;
}

const sameSet = (a: Op, b: Op) => a.session === b.session && a.date === b.date && a.position === b.position && a.setNo === b.setNo;
/** The newest change to a set replaces an older one that still waits. The older one may have landed all the same, so it counts as seen. */
export const putOp = (ops: Op[], op: Op): Op[] => {
  const old = ops.find((o) => sameSet(o, op));
  return [...ops.filter((o) => o !== old), old ? { ...op, seen: [...old.seen, old.set] } : op];
};
/** After the server answered: gone when saved, kept with the reason when refused. */
export const settle = (ops: Op[], id: string, error = '', theirs?: SetValues | null): Op[] => (error ? ops.map((o) => (o.id === id ? { ...o, error, theirs } : o)) : ops.filter((o) => o.id !== id));
/** Send a refused change again; what the other phone saved has been seen now. */
export const keepMine = (ops: Op[], id: string): Op[] => ops.map((o) => (o.id === id ? { ...o, error: '', theirs: undefined, seen: o.theirs === undefined ? o.seen : [...o.seen, o.theirs] } : o));

export function openSet(rows: { setNo: number }[], planned: number): number | null {
  if (rows.length >= planned) return null;
  for (let n = 1; n <= planned; n++) if (!rows.some((r) => r.setNo === n)) return n;
  return null;
}

/** The next index still open: from here on, then from the start. -1 when nothing is left. */
export function nextOpen(count: number, from: number, isOpen: (i: number) => boolean): number {
  for (let k = 0; k < count; k++) if (isOpen((from + k) % count)) return (from + k) % count;
  return -1;
}

/** loadKg left out: we do not know whether this is done with a weight, so the athlete is asked. */
export function startText(rows: SetRow[], setNo: number, plan: { reps: number; loadKg?: number | null }): SetText {
  const text = (kg: number | null | undefined) => (kg === undefined ? '' : kg === null ? null : String(kg));
  const own = rows.find((r) => r.setNo === setNo);
  if (own) return { reps: String(own.reps), load: text(own.loadKg) };
  const before = rows.filter((r) => r.setNo < setNo).at(-1) ?? rows.at(-1);
  return { reps: String(plan.reps), load: text(before ? before.loadKg : plan.loadKg) };
}

export function checkSet(t: SetText, needsLoad: boolean): { set: { reps: number; loadKg: number | null } } | { error: string; field: 'reps' | 'load' } {
  const reps = t.reps.trim();
  if (!/^\d{1,3}$/.test(reps) || Number(reps) > 200) return { error: 'Enter the reps you did, from 0 to 200.', field: 'reps' };
  if (needsLoad && !t.load?.trim()) return { error: 'Enter the load you used, in kg.', field: 'load' };
  if (t.load !== null && !t.load.trim()) return { error: 'Enter the kg, or choose Bodyweight.', field: 'load' };
  const loadKg = t.load === null ? null : parseLoad(t.load.replace(',', '.'));
  if (loadKg === undefined) return { error: 'Enter the kg, up to 500 with at most two decimals.', field: 'load' };
  return { set: { reps: Number(reps), loadKg } };
}

const STEP_KG = 2.5;
const STEP_REPS = 2;
/** The three quick answers, and the effort each one saves. Any other number is in the full log. */
export const EFFORTS = [
  { rpe: 5, label: 'Easy', hint: '5 of 10' },
  { rpe: 8, label: 'Right', hint: '8 of 10' },
  { rpe: 10, label: 'Too hard', hint: '10 of 10' },
] as const;

/** One step easier or harder for the next set, for the athlete to accept or not. Never harder than a coach planned, or with an injury noted. */
export function suggestNext(done: SetValues, { fixed, careful }: { fixed: boolean; careful: boolean }): { reps: number; loadKg: number | null } | null {
  const { reps, loadKg, rpe } = done;
  if (rpe === null || (rpe > EFFORTS[0].rpe && rpe < EFFORTS[2].rpe)) return null;
  const hard = rpe >= EFFORTS[2].rpe;
  if (!hard && (fixed || careful || !reps)) return null;
  const by = hard ? -1 : 1;
  const next = loadKg && (!hard || loadKg > STEP_KG) ? { reps, loadKg: Math.max(STEP_KG, Math.round((loadKg + by * STEP_KG) * 100) / 100) } : { reps: reps + by * STEP_REPS, loadKg };
  return next.reps >= 1 && next.reps <= 200 && (next.loadKg ?? 0) <= 500 ? next : null;
}

/** What to offer for the next set, given its numbers now. Too hard only ever makes it easier, easy only ever harder, and missed reps never ask for more. */
export function offerNext(done: SetValues, now: { reps: number; loadKg: number | null }, limits: { fixed: boolean; careful: boolean }): { reps: number; loadKg: number | null } | null {
  const step = suggestNext(done, limits);
  if (!step) return null;
  const to = step.loadKg === done.loadKg ? step : { ...step, reps: now.reps };
  const hard = done.rpe! >= EFFORTS[2].rpe;
  // The next set already asks for less than this one, or this one fell short.
  if (hard ? now.reps < done.reps : done.reps < now.reps) return null;
  const by = hard ? -1 : 1;
  const [reps, load] = [(to.reps - now.reps) * by, ((to.loadKg ?? 0) - (now.loadKg ?? 0)) * by];
  return reps >= 0 && load >= 0 && reps + load > 0 ? to : null;
}

/** What is left of one exercise. A timed drill is one set as long as the whole drill. */
export type Left = { position: number; sets: number; setS: number };
const seconds = (left: Left[]) => left.reduce((total, l) => total + l.sets * l.setS, 0);
export const minutesFor = (left: Left[]) => Math.ceil(seconds(left) / 60);

/** Sets to keep, by position. Takes sets off the longest exercises first, then whole exercises from the end. One set always stays. */
export function trimTo(left: Left[], minutes: number): Record<number, number> {
  const kept = left.map((l) => ({ ...l }));
  while (seconds(kept) > minutes * 60) {
    const most = Math.max(...kept.map((l) => l.sets));
    if (most < 1 || (most === 1 && kept.filter((l) => l.sets).length === 1)) break;
    kept.findLast((l) => l.sets === most)!.sets--;
  }
  return Object.fromEntries(kept.map((l) => [l.position, l.sets]));
}

// Reading the copy back. A broken place is dropped. A set that was not sent is dropped only when it could never be saved.
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isWhole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= 200;

const isValues = (s: unknown): s is SetValues | null =>
  s === null || (isObject(s) && isWhole(s.reps, 0, 200) && (s.loadKg === null || (typeof s.loadKg === 'number' && isLoad(s.loadKg))) && (s.rpe === null || isWhole(s.rpe, 1, 10)));

function isOp(v: unknown): v is Op {
  if (!isObject(v) || !isText(v.id) || !isText(v.session) || !isText(v.date) || !isIsoDate(v.date) || !isText(v.error)) return false;
  if (!isWhole(v.position, 1, 1000) || !isWhole(v.setNo, 1, MAX_SETS)) return false;
  return isValues(v.set) && Array.isArray(v.seen) && v.seen.every(isValues) && (v.theirs === undefined || isValues(v.theirs));
}

function isPlace(v: unknown): v is Place {
  return (
    isObject(v) &&
    isText(v.session) &&
    isText(v.date) &&
    isWhole(v.at, 0, 1000) &&
    Array.isArray(v.skipped) &&
    v.skipped.every((p) => isWhole(p, 1, 1000)) &&
    isObject(v.sets) &&
    Object.values(v.sets).every((n) => isWhole(n, 0, MAX_SETS)) &&
    isObject(v.typed) &&
    Object.values(v.typed).every((t) => isObject(t) && (t.reps === undefined || isText(t.reps)) && (t.load === undefined || t.load === null || isText(t.load)) && (t.rpe === undefined || t.rpe === null || isWhole(t.rpe, 1, 10))) &&
    (v.last === undefined || (isText(v.last) && /^\d+\.\d+$/.test(v.last)))
  );
}

export function parseSaved(raw: string | null): Saved {
  try {
    const v: unknown = JSON.parse(raw ?? 'null');
    if (!isObject(v) || v.v !== 1) return emptySaved;
    return { view: v.view === 'log' ? 'log' : 'one', place: isPlace(v.place) ? v.place : null, unsent: Array.isArray(v.unsent) ? v.unsent.filter(isOp) : [] };
  } catch {
    return emptySaved;
  }
}

export const serializeSaved = (s: Saved) => JSON.stringify({ v: 1, ...s });
export const savedKey = (athlete: string) => `fitsphere.session.${athlete}`;
