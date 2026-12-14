import { describe, expect, it } from 'vitest';
import { copyWeek, type DraftSession } from './program-draft';

const session = (key: string, week: number, day: number): DraftSession => ({
  key, week, day, title: `Session ${key}`, items: [{ key: `${key}-i`, item: 'jab', title: 'Jab', cue: 'Hands up', type: 'sets', sets: 3, reps: 10, load_kg: null }],
});
const keys = () => { let n = 0; return () => `new-${++n}`; };

describe('copyWeek', () => {
  it('copies every session to the chosen weeks, with its exercises, numbers and cues', () => {
    const all = copyWeek([session('a', 1, 1), session('b', 1, 3)], 1, [2, 3], keys());
    expect(all.map((s) => [s.week, s.day, s.title])).toEqual([[1, 1, 'Session a'], [1, 3, 'Session b'], [2, 1, 'Session a'], [2, 3, 'Session b'], [3, 1, 'Session a'], [3, 3, 'Session b']]);
    expect(all[2]!.items[0]).toMatchObject({ item: 'jab', cue: 'Hands up', sets: 3, reps: 10 });
  });
  it('gives every copy its own keys, so editing one leaves the other alone', () => {
    const all = copyWeek([session('a', 1, 1)], 1, [2, 3], keys());
    const used = all.flatMap((s) => [s.key, ...s.items.map((i) => i.key)]);
    expect(new Set(used).size).toBe(used.length);
    expect(all[1]!.items[0]).not.toBe(all[0]!.items[0]);
  });
  it('replaces what the chosen weeks held, and leaves the other weeks', () => {
    const all = copyWeek([session('a', 1, 1), session('old', 2, 5), session('keep', 3, 2)], 1, [2], keys());
    expect(all.map((s) => [s.week, s.title])).toEqual([[1, 'Session a'], [3, 'Session keep'], [2, 'Session a']]);
  });
  it('never replaces the week it copies from', () => {
    const start = [session('a', 1, 1)];
    expect(copyWeek(start, 1, [1], keys())).toEqual(start);
  });
});
