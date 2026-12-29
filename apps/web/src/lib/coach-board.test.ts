import { describe, expect, it } from 'vitest';
import { planStage, splitCoaches } from './coach-board';

describe('planStage', () => {
  it('is finished only after the last week', () => {
    // Two weeks from 1 December: the last day is the 14th.
    expect(planStage('2026-12-01', 2, '2026-12-14')).toEqual({ stage: 'active', label: 'wk 2' });
    expect(planStage('2026-12-01', 2, '2026-12-15')).toEqual({ stage: 'finished', label: 'finished' });
  });
  it('does not call a plan that has not begun finished', () => {
    expect(planStage('2026-12-20', 2, '2026-12-15')).toEqual({ stage: 'active', label: 'not started' });
  });
  it('keeps an athlete active while the program has no published weeks to count', () => {
    expect(planStage('2026-12-01', null, '2026-12-15')).toEqual({ stage: 'active', label: 'not started' });
  });
});

describe('splitCoaches', () => {
  it('puts suspended coaches and coaches without athletes apart', () => {
    const c = (id: string, athletes: number, suspended = false) => ({ id, athletes, suspended });
    const { coaching, idle } = splitCoaches([c('a', 3), c('b', 0), c('c', 2, true)]);
    expect(coaching.map((x) => x.id)).toEqual(['a']);
    expect(idle.map((x) => x.id)).toEqual(['b', 'c']);
  });
});
