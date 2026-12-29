import { startTimer, tick, type TimerState } from '@fitsphere/core';

/**
 * The rest between sets, kept in this tab so a refresh does not lose it. One rest at a time: a new one replaces the
 * last. It holds ids and times only, never reps, loads or names. Where storage is blocked, the rest still runs until
 * a refresh.
 */
const KEY = 'fitsphere.rest.v1';

// The prescription has no rest for sets; 90 s suits most lifting.
export const REST_S = 90;

/** Whose rest it is, and the set it comes before. Any difference means it is not this rest. */
export const restFor = (r: { athlete: string; session: string; date: string; position: number; setNo: number }) =>
  [r.athlete, r.session, r.date, r.position, r.setNo].join(':');

/** The same for a workout on Train, by the set it comes after: once that set is undone, its rest belongs to nothing. */
export const restAfter = (r: { athlete: string; workout: string; entry: string; set: string }) =>
  ['train', r.athlete, r.workout, r.entry, r.set].join(':');

/** Used only where the browser refuses storage. */
let kept: string | null = null;

export function clearRest() {
  kept = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** Call when a rest starts or changes, not on each tick: the time passed is worked out on reading. */
export function saveRest(scope: string, t: TimerState, now = Date.now()) {
  if (t.phase === 'done') return clearRest();
  const raw = JSON.stringify({ scope, at: now, leftMs: t.remainingMs });
  try {
    sessionStorage.setItem(KEY, raw);
    kept = null;
  } catch {
    kept = raw;
  }
}

/** The rest still running for this set, less the real time since it was saved; null when there is none. */
export function readRest(scope: string, now = Date.now()): TimerState | null {
  try {
    const saved = JSON.parse(kept ?? sessionStorage.getItem(KEY) ?? 'null');
    if (saved?.scope !== scope || !Number.isFinite(saved.at) || !Number.isFinite(saved.leftMs) || saved.leftMs <= 0) return null;
    // A clock moved back must not add time.
    const t = tick(startTimer({ rounds: 1, workS: saved.leftMs / 1000, restS: 0 }), Math.max(0, now - saved.at));
    return t.phase === 'done' ? null : t;
  } catch {
    return null;
  }
}
