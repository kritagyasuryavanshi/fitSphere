import { addTime, skip, startTimer, tick } from '@fitsphere/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRest, readRest, restAfter, restFor, saveRest } from './rest-timer';

const NOW = 1_800_000_000_000;
const mine = { athlete: 'athlete-a', session: 'session-a', date: '2026-12-25', position: 1, setNo: 2 };
const scope = restFor(mine);
const rest = () => startTimer({ rounds: 1, workS: 90, restS: 0 });

describe('the saved rest', () => {
  const items = new Map<string, string>();
  beforeEach(() => {
    items.clear();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
      removeItem: (k: string) => void items.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('comes back with the real time passed taken off', () => {
    saveRest(scope, rest(), NOW);
    expect(readRest(scope, NOW + 20_000)).toMatchObject({ phase: 'work', running: true, remainingMs: 70_000 });
    // Reading does not restart it: a second refresh counts from the same moment.
    expect(readRest(scope, NOW + 50_000)?.remainingMs).toBe(40_000);
  });

  it('keeps the added 30 seconds', () => {
    saveRest(scope, rest(), NOW);
    saveRest(scope, addTime(tick(rest(), 10_000), 30_000), NOW + 10_000);
    expect(readRest(scope, NOW + 15_000)?.remainingMs).toBe(105_000);
  });

  it('does not bring back a rest that ended, was skipped or was cleared', () => {
    saveRest(scope, rest(), NOW);
    expect(readRest(scope, NOW + 89_999)).not.toBeNull();
    expect(readRest(scope, NOW + 90_000)).toBeNull();

    saveRest(scope, skip(rest()), NOW);
    expect(readRest(scope, NOW)).toBeNull();

    saveRest(scope, rest(), NOW);
    clearRest();
    expect(readRest(scope, NOW)).toBeNull();
  });

  it.each([
    ['account', { athlete: 'athlete-b' }],
    ['session', { session: 'session-b' }],
    ['date', { date: '2026-12-26' }],
    ['exercise', { position: 2 }],
    ['next set', { setNo: 3 }],
  ])('belongs to one %s', (_, other) => {
    saveRest(scope, rest(), NOW);
    expect(readRest(restFor({ ...mine, ...other }), NOW)).toBeNull();
  });

  it.each([
    ['account', { athlete: 'athlete-b' }],
    ['workout', { workout: 'workout-b' }],
    ['exercise', { entry: 'entry-b' }],
    ['set', { set: 'set-b' }],
  ])('on Train belongs to one %s', (_, other) => {
    const after = { athlete: 'athlete-a', workout: 'workout-a', entry: 'entry-a', set: 'set-a' };
    saveRest(restAfter(after), rest(), NOW);
    expect(readRest(restAfter(after), NOW)?.remainingMs).toBe(90_000);
    expect(readRest(restAfter({ ...after, ...other }), NOW)).toBeNull();
  });

  it('never grows when the phone clock moves back', () => {
    saveRest(scope, rest(), NOW);
    expect(readRest(scope, NOW - 3_600_000)?.remainingMs).toBe(90_000);
  });

  it('ignores a damaged value', () => {
    saveRest(scope, rest(), NOW);
    const [key, good] = [...items][0]!;
    const bad = ['', '{', 'null', '7', '[]', '{}', ...[{ at: 'x' }, { at: null }, { leftMs: '90000' }, { leftMs: -1 }].map((b) => JSON.stringify({ ...JSON.parse(good), ...b }))];
    for (const value of bad) {
      items.set(key, value);
      expect(readRest(scope, NOW)).toBeNull();
    }
  });

  it('does not throw when the browser blocks storage', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(() => saveRest(scope, rest(), NOW)).not.toThrow();
    // It still runs, until a refresh.
    expect(readRest(scope, NOW + 20_000)?.remainingMs).toBe(70_000);
    expect(clearRest).not.toThrow();
    expect(readRest(scope, NOW)).toBeNull();

    // Some browsers throw on touching sessionStorage at all.
    vi.unstubAllGlobals();
    const own = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get: blocked });
    try {
      expect(() => saveRest(scope, rest(), NOW)).not.toThrow();
      expect(readRest(scope, NOW)?.remainingMs).toBe(90_000);
      expect(clearRest).not.toThrow();
      expect(readRest(scope, NOW)).toBeNull();
    } finally {
      if (own) Object.defineProperty(globalThis, 'sessionStorage', own);
      else Reflect.deleteProperty(globalThis, 'sessionStorage');
    }
  });
});
