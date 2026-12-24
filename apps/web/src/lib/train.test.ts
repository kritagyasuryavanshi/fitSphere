import { describe, expect, it } from 'vitest';
import { nextSessions, pastSessions } from './session-preview';
import { sessionFit, trainingDefaults } from './starter';
import { addEntry, addSet, again, discard, emptyStore, finish, finishedBetween, isDone, newEntry, nextSet, parseStore, removeSet, serializeStore, setRounds, start, storeKey, swap, swapsFor, type Entry, type Store, type Workout } from './train';

const bench = (over: Partial<Entry> = {}): Entry => ({
  ...newEntry('e1', { title: 'Bench press', kind: 'sets', plan: { sets: 3, reps: 8, load_kg: 40 }, cue: 'Feet flat', itemId: 'bench', href: '/learn/gym/barbell-bench-press' }),
  ...over,
});
const rounds = newEntry('e2', { title: 'Boxing rounds', kind: 'rounds', plan: { rounds: 3, work_s: 120, rest_s: 60 }, cue: '', itemId: null, href: null });
const workout = (over: Partial<Workout> = {}): Workout => ({ id: 'w1', title: 'Push', source: 'reviewed', place: 'full_gym', startedAt: 1, finishedAt: null, entries: [bench(), rounds], ...over });
const open: Store = { draft: workout(), history: [] };
const set = (id: string) => ({ id, reps: 8, loadKg: 40 });

describe('own and picked workouts', () => {
  it('repeats the last set, and undo removes only that one', () => {
    expect(nextSet(bench())).toEqual({ reps: 8, loadKg: 40 });
    const one = addSet(open, 'w1', 'e1', { id: 's1', reps: 6, loadKg: 42.5 });
    expect(nextSet(one.draft!.entries[0]!)).toEqual({ reps: 6, loadKg: 42.5 });
    const two = addSet(one, 'w1', 'e1', { id: 's2', reps: 6, loadKg: 42.5 });
    expect(removeSet(two, 'w1', 'e1', 's2').draft!.entries[0]!.sets.map((x) => x.id)).toEqual(['s1']);
  });

  it('saves the same set once, and refuses numbers out of range', () => {
    const one = addSet(open, 'w1', 'e1', set('s1'));
    expect(addSet(one, 'w1', 'e1', set('s1'))).toBe(one);
    expect(addSet(open, 'w1', 'e1', { id: 'x', reps: 201, loadKg: null })).toBe(open);
    expect(addSet(open, 'w1', 'e1', { id: 'x', reps: 5, loadKg: 501 })).toBe(open);
  });

  it('never starts over an interrupted workout', () => {
    expect(start(open, workout({ id: 'w2' }))).toBe(open);
    expect(start(emptyStore, workout({ id: 'w2' })).draft!.id).toBe('w2');
  });

  it('finishes early once, and a late change in another tab does nothing', () => {
    expect(finish(open, 'w1', 9)).toBe(open);
    const done = finish(addSet(open, 'w1', 'e1', set('s1')), 'w1', 9);
    expect(done.draft).toBeNull();
    expect(done.history.map((w) => [w.id, w.finishedAt])).toEqual([['w1', 9]]);
    expect(isDone(done.history[0]!.entries[0]!)).toBe(false);
    expect(finish(done, 'w1', 10)).toBe(done);
    expect(addSet(done, 'w1', 'e1', set('s2'))).toBe(done);
    expect(discard(done, 'w1')).toBe(done);
  });

  it('counts rounds up to the plan', () => {
    const three = setRounds(open, 'w1', 'e2', 3);
    expect(isDone(three.draft!.entries[1]!)).toBe(true);
    expect(setRounds(three, 'w1', 'e2', 4)).toBe(three);
  });

  it('starts an own workout again from what was done, with nothing logged', () => {
    let n = 0;
    const did = workout({ source: 'own', entries: [bench({ sets: [set('a'), { id: 'b', reps: 9, loadKg: 45 }] })] });
    const next = again(did, 5, () => `n${n++}`);
    expect(next.id).not.toBe('w1');
    expect(next.entries[0]).toMatchObject({ sets: [], plan: { sets: 2, reps: 9, load_kg: 45 } });
    expect(again({ ...did, source: 'reviewed' }, 5, () => 'x').entries[0]!.plan).toEqual({ sets: 3, reps: 8, load_kg: 40 });
  });
});

describe('workouts by day', () => {
  it('counts a workout on its India date, and an open one on none', () => {
    const at = (id: string, iso: string | null) => workout({ id, finishedAt: iso === null ? null : Date.parse(iso) });
    // 19:00 UTC on Sunday 20 December is already Monday 21 December in India.
    const history = [at('monday', '2026-12-20T19:00:00Z'), at('sunday', '2026-12-20T10:00:00Z'), at('open', null)];
    expect(finishedBetween(history, '2026-12-21', '2026-12-27').map((w) => w.id)).toEqual(['monday']);
  });
});

describe('reviewed swaps', () => {
  const alt = { itemId: 'db-bench', title: 'Dumbbell bench press', href: '/learn/gym/dumbbell-bench-press' };
  const reviewed = { bench: [alt] };

  it('offers only linked reviewed exercises, in a full gym, before the first set', () => {
    expect(swapsFor(workout(), bench(), reviewed)).toEqual([alt]);
    expect(swapsFor(workout(), bench({ itemId: 'other' }), reviewed)).toEqual([]);
    expect(swapsFor(workout({ place: 'home' }), bench(), reviewed)).toEqual([]);
    expect(swapsFor(workout({ source: 'own' }), bench(), reviewed)).toEqual([]);
    expect(swapsFor(workout(), bench({ sets: [set('s1')] }), reviewed)).toEqual([]);
    expect(swapsFor(workout({ entries: [bench(), bench({ id: 'e3', itemId: 'db-bench' })] }), bench(), reviewed)).toEqual([]);
  });

  it('keeps sets and reps, and drops the load and cue of the old exercise', () => {
    const e = swap(open, 'w1', 'e1', alt).draft!.entries[0]!;
    expect(e).toMatchObject({ title: alt.title, itemId: 'db-bench', cue: '', swappedFrom: 'Bench press', plan: { sets: 3, reps: 8, load_kg: null } });
    const logged = addSet(open, 'w1', 'e1', set('s1'));
    expect(swap(logged, 'w1', 'e1', alt)).toBe(logged);
  });
});

describe('the saved copy', () => {
  it('recovers a draft as it was left', () => {
    const s = addEntry(addSet(open, 'w1', 'e1', set('s1')), 'w1', { ...rounds, id: 'e3' });
    expect(parseStore(serializeStore(s))).toEqual(s);
    expect(parseStore(null)).toEqual(emptyStore);
  });

  it('is separate for each athlete', () => {
    expect(storeKey('a')).not.toBe(storeKey('b'));
  });

  it('refuses a damaged copy, and links that leave the lessons', () => {
    expect(parseStore('{')).toBeNull();
    expect(parseStore('{"v":2,"draft":null,"history":[]}')).toBeNull();
    expect(parseStore(serializeStore({ draft: workout({ entries: [bench({ href: 'javascript:alert(1)' })] }), history: [] }))).toBeNull();
  });
});

describe('what fits now', () => {
  it('needs the time and the equipment', () => {
    expect(sessionFit('boxing-foundations', 45, 'bodyweight')).toBe('fits');
    expect(sessionFit('boxing-foundations', 35, 'bodyweight')).toBe('long');
    expect(sessionFit('boxing-foundations', 30, 'bodyweight')).toBeNull();
    expect(sessionFit('sc-build-your-base-home', 45, 'bodyweight')).toBeNull();
    expect(sessionFit('gym-foundations-v2', 60, 'home')).toBeNull();
    expect(sessionFit('gym-foundations-v2', 60, 'full_gym')).toBe('fits');
    expect(sessionFit('not-reviewed', 60, 'full_gym')).toBeNull();
  });

  it('starts from the sign-up answers, and assumes no equipment without them', () => {
    expect(trainingDefaults([], undefined)).toEqual({ minutes: 45, place: 'bodyweight' });
    expect(trainingDefaults([{ category_id: 'sc', answers: { place: 'home', minutes: '30' } }], ['gym'])).toEqual({ minutes: 30, place: 'home' });
  });
});

describe('session previews', () => {
  const plan: Record<string, { id: string }[]> = { '2026-12-16': [{ id: 'too-old' }], '2026-12-17': [{ id: 'a' }], '2026-12-23': [{ id: 'b' }], '2026-12-24': [{ id: 'today' }], '2026-12-25': [{ id: 'c' }, { id: 'd' }], '2026-12-30': [{ id: 'e' }, { id: 'f' }] };
  const due = (date: string) => plan[date] ?? [];

  it('looks back a week and forward, never at today', () => {
    expect(pastSessions(due, '2026-12-24')).toEqual([{ id: 'b', date: '2026-12-23' }, { id: 'a', date: '2026-12-17' }]);
    expect(nextSessions(due, '2026-12-24').map((s) => s.id)).toEqual(['c', 'd', 'e']);
  });
});
