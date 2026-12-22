import { describe, expect, it } from 'vitest';
import { nextTarget, percentLoad } from './progression';

describe('percentLoad', () => {
  it('turns a percent of the best lift into a load the plates can make, rounded down so it is never heavier than planned', () => {
    expect(percentLoad(80, 140)).toBe(110);
    expect(percentLoad(85, 150)).toBe(127.5);
    expect(percentLoad(100, 104.9)).toBe(102.5);
    expect(percentLoad(85, 132.5)).toBe(112.5);
    expect(percentLoad(100, 101)).toBe(100);
  });
  it('never rounds a light lift down to an empty bar of 0 kg', () => {
    expect(percentLoad(30, 3)).toBe(2.5);
  });
});

describe('nextTarget', () => {
  it('adds 2.5 kg when every set hit the top of the rep range', () => {
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 9, loadKg: 50 }])).toEqual({ loadKg: 52.5, change: 'increase' });
  });

  it('never suggests more than the 500 kg a set log takes', () => {
    expect(nextTarget(8, 1, [{ reps: 8, loadKg: 497.5 }])).toEqual({ loadKg: 500, change: 'increase' });
    expect(nextTarget(8, 1, [{ reps: 8, loadKg: 498 }])).toEqual({ loadKg: 498, change: 'max' });
    expect(nextTarget(8, 1, [{ reps: 8, loadKg: 500 }])).toEqual({ loadKg: 500, change: 'max' });
    expect(nextTarget(8, 1, [{ reps: 7, loadKg: 500 }])).toEqual({ loadKg: 500, change: 'keep' });
  });

  it('keeps the weight when any set fell short', () => {
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 7, loadKg: 50 }])).toEqual({ loadKg: 50, change: 'keep' });
  });

  it('counts from the heaviest load used', () => {
    expect(nextTarget(10, 2, [{ reps: 10, loadKg: 20 }, { reps: 10, loadKg: 22.5 }])).toEqual({ loadKg: 25, change: 'increase' });
    expect(nextTarget(10, 2, [{ reps: 10, loadKg: 22.5 }, { reps: 6, loadKg: 20 }])).toEqual({ loadKg: 22.5, change: 'keep' });
  });

  it('adds exactly, without floating point drift', () => {
    expect(nextTarget(5, 1, [{ reps: 5, loadKg: 0.1 + 0.2 }])?.loadKg).toBe(2.8);
    expect(nextTarget(5, 1, [{ reps: 5, loadKg: 47.5 }])?.loadKg).toBe(50);
  });

  it('keeps the weight when fewer sets were done than planned, even if each hit the top', () => {
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }])).toEqual({ loadKg: 50, change: 'keep' });
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }])).toEqual({ loadKg: 52.5, change: 'increase' });
  });

  it('suggests nothing for bodyweight work, or without sets', () => {
    expect(nextTarget(10, 1, [{ reps: 10, loadKg: null }])).toBeNull();
    expect(nextTarget(10, 1, [])).toBeNull();
  });

  it('ignores bodyweight sets when some sets had a load', () => {
    expect(nextTarget(8, 2, [{ reps: 8, loadKg: 40 }, { reps: 8, loadKg: null }])).toEqual({ loadKg: 42.5, change: 'increase' });
  });

  it('judges only the planned sets, so an extra set neither blocks nor sets the target', () => {
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 5, loadKg: 50 }])).toEqual({ loadKg: 52.5, change: 'increase' });
    expect(nextTarget(8, 3, [{ reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 8, loadKg: 50 }, { reps: 1, loadKg: 60 }])).toEqual({ loadKg: 52.5, change: 'increase' });
  });
});
