import { describe, expect, it } from 'vitest';
import { applyOps, checkSet, keepMine, emptySaved, minutesFor, nextOpen, offerNext, openSet, parseSaved, putOp, serializeSaved, settle, startText, suggestNext, trimTo, unsentFor, type Op, type Saved, type SetValues } from './session-log';

const op = (setNo: number, over: Partial<Op> = {}): Op => ({ id: `op-${setNo}`, session: 's1', date: '2026-12-27', position: 1, setNo, set: { reps: 8, loadKg: 50, rpe: null }, seen: [null], error: '', ...over });

/** The rule of public.change_set: numbers the phone has not seen are never written over. */
const clashes = (op: Pick<Op, 'set' | 'seen'>, now: SetValues | null) => ![op.set, ...op.seen].some((v) => JSON.stringify(v) === JSON.stringify(now));

describe('sets that are not sent yet', () => {
  it('shows them over the saved rows, only for their own session and date', () => {
    const saved = { 1: [{ setNo: 1, reps: 8, loadKg: 40, rpe: 7 }] };
    const ops = [op(1), op(2), op(3, { session: 'other' }), op(3, { date: '2026-12-26' })];
    expect(applyOps(saved, ops, 's1', '2026-12-27')[1]).toEqual([
      { setNo: 1, reps: 8, loadKg: 50, rpe: null },
      { setNo: 2, reps: 8, loadKg: 50, rpe: null },
    ]);
    expect(saved[1]).toHaveLength(1);
  });

  it('an undo hides the set, also one the server may already have', () => {
    expect(applyOps({ 1: [{ setNo: 1, reps: 8, loadKg: 40, rpe: 7 }] }, [op(1, { set: null })], 's1', '2026-12-27')[1]).toEqual([]);
  });

  it('keeps one change per set, the newest, so five sets with corrections replay as five', () => {
    let ops: Op[] = [];
    for (let n = 1; n <= 5; n++) ops = putOp(ops, op(n));
    ops = putOp(ops, op(2, { id: 'fixed', set: { reps: 6, loadKg: 45, rpe: 9 } }));
    expect(ops).toHaveLength(5);
    expect(ops.find((o) => o.setNo === 2)).toMatchObject({ id: 'fixed', set: { reps: 6 } });
  });

  it('a late answer for an older change leaves the newer one waiting', () => {
    const ops = putOp([op(1)], op(1, { id: 'newer' }));
    expect(settle(ops, 'op-1')).toHaveLength(1);
    expect(settle(ops, 'newer')).toEqual([]);
    expect(settle(ops, 'newer', 'Refused.')[0]).toMatchObject({ error: 'Refused.' });
  });

  it('counts only this session', () => expect(unsentFor([op(1), op(2, { session: 'x' })], 's1', '2026-12-27')).toHaveLength(1));
});

describe('the same set on two phones', () => {
  const mine = { reps: 8, loadKg: 50, rpe: null };
  const theirs = { reps: 5, loadKg: 60, rpe: 9 };
  it('goes ahead when the saved set is what this phone last saw, or already has the change', () => {
    expect(clashes(op(1), null)).toBe(false);
    expect(clashes(op(1), mine)).toBe(false);
    expect(clashes(op(1, { set: null, seen: [mine] }), mine)).toBe(false);
  });
  it('stops a save or an undo over numbers this phone never showed', () => {
    expect(clashes(op(1), theirs)).toBe(true);
    expect(clashes(op(1, { set: null, seen: [mine] }), theirs)).toBe(true);
    // Removed on the other phone, so this correction would bring it back.
    expect(clashes(op(1, { seen: [mine], set: theirs }), null)).toBe(true);
  });
  it('knows its own earlier change, which may have landed although the answer was lost', () => {
    const ops = putOp([op(1)], op(1, { id: 'fix', set: { ...mine, reps: 6 }, seen: [mine] }));
    expect(ops).toHaveLength(1);
    for (const now of [null, mine, { ...mine, reps: 6 }]) expect(clashes(ops[0]!, now)).toBe(false);
    expect(clashes(ops[0]!, theirs)).toBe(true);
  });
  it('is sent only after the athlete chose to keep it', () => {
    const [asked] = settle([op(1)], 'op-1', 'Different.', theirs);
    expect(asked).toMatchObject({ error: 'Different.', theirs });
    const [kept] = keepMine([asked!], 'op-1');
    expect(kept).toMatchObject({ error: '', set: mine });
    expect(clashes(kept!, theirs)).toBe(false);
  });
});

describe('which set is next', () => {
  it('is the first one missing, also after an undo in the middle', () => {
    expect(openSet([], 3)).toBe(1);
    expect(openSet([{ setNo: 1 }, { setNo: 3 }], 3)).toBe(2);
    expect(openSet([{ setNo: 1 }, { setNo: 2 }, { setNo: 3 }], 3)).toBeNull();
    expect(openSet([], 0)).toBeNull();
    // Shortened to two sets with sets 1 and 3 done: that is two.
    expect(openSet([{ setNo: 1 }, { setNo: 3 }], 2)).toBeNull();
  });

  it('looks forward first, then comes back to what was left for later', () => {
    const open = [true, false, true, false];
    expect(nextOpen(4, 1, (i) => open[i]!)).toBe(2);
    expect(nextOpen(4, 3, (i) => open[i]!)).toBe(0);
    expect(nextOpen(4, 0, () => false)).toBe(-1);
  });
});

describe('the numbers a set starts with', () => {
  it('its own log, then the set before it, then the plan', () => {
    const rows = [{ setNo: 1, reps: 7, loadKg: 52.5, rpe: 8 }];
    expect(startText(rows, 1, { reps: 8, loadKg: 50 })).toEqual({ reps: '7', load: '52.5' });
    // The reps go back to the plan. The weight stays what was used.
    expect(startText(rows, 2, { reps: 8, loadKg: 50 })).toEqual({ reps: '8', load: '52.5' });
    expect(startText([], 1, { reps: 8, loadKg: 50 })).toEqual({ reps: '8', load: '50' });
  });
  it('bodyweight is an answer, and an unknown load is a question', () => {
    expect(startText([], 1, { reps: 8, loadKg: null })).toEqual({ reps: '8', load: null });
    expect(startText([], 1, { reps: 8 })).toEqual({ reps: '8', load: '' });
  });
});

describe('checking a set', () => {
  it('never reads an empty load as bodyweight', () => {
    expect(checkSet({ reps: '8', load: '' }, false)).toEqual({ error: 'Enter the kg, or choose Bodyweight.', field: 'load' });
    expect(checkSet({ reps: '8', load: null }, false)).toEqual({ set: { reps: 8, loadKg: null } });
    expect(checkSet({ reps: '8', load: '52.5' }, false)).toEqual({ set: { reps: 8, loadKg: 52.5 } });
  });
  it('spaces are still a question, not bodyweight', () => expect(checkSet({ reps: '8', load: ' ' }, false)).toEqual({ error: 'Enter the kg, or choose Bodyweight.', field: 'load' }));
  it('a percent plan needs a weight', () => expect(checkSet({ reps: '8', load: null }, true)).toEqual({ error: 'Enter the load you used, in kg.', field: 'load' }));
  it.each(['', '-1', '201', '8.5', 'x'])('refuses %j reps', (reps) => expect(checkSet({ reps, load: null }, false)).toMatchObject({ field: 'reps' }));
  it.each(['501', '-2', '5.555', 'x'])('refuses %j kg', (load) => expect(checkSet({ reps: '8', load }, false)).toMatchObject({ field: 'load' }));
  it('takes zero reps, a failed attempt, and a comma', () => {
    expect(checkSet({ reps: '0', load: '50' }, false)).toEqual({ set: { reps: 0, loadKg: 50 } });
    expect(checkSet({ reps: '8', load: '52,5' }, false)).toEqual({ set: { reps: 8, loadKg: 52.5 } });
  });
});

describe('a change for the next set', () => {
  const free = { fixed: false, careful: false };
  it('needs an effort, and an extreme one', () => {
    expect(suggestNext({ reps: 8, loadKg: 50, rpe: null }, free)).toBeNull();
    expect(suggestNext({ reps: 8, loadKg: 50, rpe: 8 }, free)).toBeNull();
  });
  it('is one step lighter or heavier', () => {
    expect(suggestNext({ reps: 8, loadKg: 50, rpe: 10 }, free)).toEqual({ reps: 8, loadKg: 47.5 });
    expect(suggestNext({ reps: 8, loadKg: 50, rpe: 5 }, free)).toEqual({ reps: 8, loadKg: 52.5 });
  });
  it('is two reps for bodyweight', () => {
    expect(suggestNext({ reps: 10, loadKg: null, rpe: 10 }, free)).toEqual({ reps: 8, loadKg: null });
    expect(suggestNext({ reps: 10, loadKg: null, rpe: 4 }, free)).toEqual({ reps: 12, loadKg: null });
  });
  it('is never heavier than a coach planned, or with an injury noted, but can be lighter', () => {
    for (const ctx of [{ fixed: true, careful: false }, { fixed: false, careful: true }]) {
      expect(suggestNext({ reps: 8, loadKg: 50, rpe: 4 }, ctx)).toBeNull();
      expect(suggestNext({ reps: 8, loadKg: 50, rpe: 10 }, ctx)).toEqual({ reps: 8, loadKg: 47.5 });
    }
  });
  it('asks for no more after a set with no reps', () => {
    expect(suggestNext({ reps: 0, loadKg: null, rpe: 5 }, free)).toBeNull();
    expect(suggestNext({ reps: 0, loadKg: 0, rpe: 5 }, free)).toBeNull();
    expect(suggestNext({ reps: 0, loadKg: 50, rpe: 4 }, free)).toBeNull();
  });
  it('stays inside what can be logged', () => {
    expect(suggestNext({ reps: 8, loadKg: 2.5, rpe: 10 }, free)).toEqual({ reps: 6, loadKg: 2.5 });
    expect(suggestNext({ reps: 1, loadKg: null, rpe: 10 }, free)).toBeNull();
    expect(suggestNext({ reps: 8, loadKg: 500, rpe: 3 }, free)).toBeNull();
  });
});

describe('the change offered for the next set', () => {
  const free = { fixed: false, careful: false };
  const set = (reps: number, loadKg: number | null, rpe: number | null = null) => ({ reps, loadKg, rpe });
  it('too hard is never answered with more than the next set asks', () => {
    expect(offerNext(set(15, null, 10), set(8, null), free)).toBeNull();
    expect(offerNext(set(15, 50, 10), set(8, 50), free)).toBeNull();
    expect(offerNext(set(8, null, 10), set(8, null), free)).toEqual({ reps: 6, loadKg: null });
    expect(offerNext(set(5, null, 10), set(8, null), free)).toEqual({ reps: 3, loadKg: null });
  });
  it('easy is never answered with less, nor with more after missed reps', () => {
    expect(offerNext(set(3, null, 5), set(8, null), free)).toBeNull();
    expect(offerNext(set(3, 50, 5), set(8, 50), free)).toBeNull();
    expect(offerNext(set(8, null, 5), set(8, null), free)).toEqual({ reps: 10, loadKg: null });
  });
  it('a weight changes by one step and the planned reps stay', () => {
    expect(offerNext(set(6, 50, 10), set(8, 50), free)).toEqual({ reps: 8, loadKg: 47.5 });
    expect(offerNext(set(9, 50, 5), set(8, 50), free)).toEqual({ reps: 8, loadKg: 52.5 });
    expect(offerNext(set(8, 50, 8), set(8, 50), free)).toBeNull();
  });
});

describe('less time', () => {
  const left = [
    { position: 1, sets: 3, setS: 130 },
    { position: 2, sets: 3, setS: 130 },
    { position: 3, sets: 1, setS: 600 },
  ];
  it('takes sets off before it takes exercises off', () => {
    expect(trimTo(left, 19)).toEqual({ 1: 2, 2: 2, 3: 1 });
    expect(trimTo(left, 60)).toEqual({ 1: 3, 2: 3, 3: 1 });
  });
  it('then leaves out the last exercises, and always keeps one set', () => {
    expect(trimTo(left, 5)).toEqual({ 1: 1, 2: 1, 3: 0 });
    expect(trimTo(left, 1)).toEqual({ 1: 1, 2: 0, 3: 0 });
  });
  it('rounds the time up', () => expect(minutesFor(left)).toBe(23));
});

describe('the copy in this browser', () => {
  const saved: Saved = { view: 'log', place: { session: 's1', date: '2026-12-27', at: 2, skipped: [3], sets: { 1: 2 }, typed: { '1.2': { reps: '9', load: null } } }, unsent: [op(1)] };
  it('comes back as it was', () => expect(parseSaved(serializeSaved(saved))).toEqual(saved));
  it('starts empty, also when it is not ours', () => {
    for (const raw of [null, '', '{', '[]', '{"v":2}']) expect(parseSaved(raw)).toEqual(emptySaved);
  });
  it('drops a broken place and keeps the sets that were not sent', () => {
    const raw = JSON.stringify({ v: 1, view: 'x', place: { session: 5 }, unsent: [op(1), { ...op(2), set: { reps: 999, loadKg: 0, rpe: 1 } }] });
    expect(parseSaved(raw)).toEqual({ view: 'one', place: null, unsent: [op(1)] });
  });
});
