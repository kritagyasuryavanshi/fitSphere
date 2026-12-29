import { useSyncExternalStore } from 'react';
import { movementById } from './movements';

// One practice set at a time, kept in this browser tab only. It is not the training log and never reaches an account.
// Besides the practice itself we store one time, `until`, so an old practice can expire.

export const SETS = 3;
export const REST_SECONDS = 30;
export const MIN_REPS = 1;
export const MAX_REPS = 50;

const KEY = 'fs-explore-practice';
const LIFE_MS = 2 * 60 * 60 * 1000;

export type Practice = {
  id: string;
  reps: number;
  /** Reps done in each finished set. */
  sets: number[];
  /** When the rest ends, in epoch milliseconds. */
  rest: number | null;
};
type Saved = Practice & { until: number };

// undefined means storage has not been read yet. If storage is blocked, this copy still works until a refresh.
let current: Saved | null | undefined;
const listeners = new Set<() => void>();

const whole = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

function read(): Saved | null {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null');
    if (!value || typeof value !== 'object') return null;
    const { id, reps, sets, rest, until } = value as Record<string, unknown>;
    const now = Date.now();
    if (typeof id !== 'string' || !movementById(id)) return null;
    if (!whole(reps, MIN_REPS, MAX_REPS) || !whole(until, now, now + LIFE_MS)) return null;
    if (!Array.isArray(sets) || sets.length > SETS || !sets.every((n) => whole(n, MIN_REPS, MAX_REPS))) return null;
    if (rest !== null && !whole(rest, 0, now + REST_SECONDS * 1000)) return null;
    return { id, reps, sets: sets as number[], rest, until };
  } catch {
    return null;
  }
}

function store(value: Saved | null) {
  try {
    if (value) window.sessionStorage.setItem(KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage is blocked or full. The copy in memory carries on.
  }
}

export function getPractice(): Practice | null {
  if (current === undefined) current = read();
  return current;
}

export function setPractice(next: Practice | null) {
  current = next && { ...next, until: Date.now() + LIFE_MS };
  store(current);
  listeners.forEach((listener) => listener());
}

export const newPractice = (id: string, reps = 10): Practice => ({ id, reps, sets: [], rest: null });

function subscribe(listener: () => void) {
  const dropOld = () => {
    // After a reload this can run before the first read, so read first or a saved practice would be removed.
    getPractice();
    if (current && current.until <= Date.now()) setPractice(null);
    else if (!current) store(null);
  };
  listeners.add(listener);
  document.addEventListener('visibilitychange', dropOld);
  dropOld();
  return () => {
    listeners.delete(listener);
    document.removeEventListener('visibilitychange', dropOld);
  };
}

export const usePractice = () => useSyncExternalStore(subscribe, getPractice, () => null);
