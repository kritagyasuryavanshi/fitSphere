import { describe, expect, it } from 'vitest';
import { homeTipDue, weekRecap } from './week-recap';

// 2026-12-24 is a Thursday, so the week runs from Monday 21 December.
const today = '2026-12-24';

describe('weekRecap', () => {
  it('compares the same days of both weeks, not a part week with a full one', () => {
    expect(weekRecap(['2026-12-21', '2026-12-23', '2026-12-15', '2026-12-18', '2026-12-20'], today)).toEqual({ now: 2, before: 1, whole: 3 });
  });
  it('counts two sessions on one day as two, and today itself', () => {
    expect(weekRecap(['2026-12-24', '2026-12-24', '2026-12-17'], today)).toEqual({ now: 2, before: 1, whole: 1 });
  });
  it('says nothing without a week to compare with', () => {
    expect(weekRecap([], today)).toBeNull();
    expect(weekRecap(['2026-12-22'], today)).toBeNull();
    expect(weekRecap(['2026-12-10'], today)).toBeNull();
  });
  it('still shows last week before the first session of this one', () => {
    expect(weekRecap(['2026-12-19'], today)).toEqual({ now: 0, before: 0, whole: 1 });
  });
});

describe('homeTipDue', () => {
  it('waits for three separate training days', () => {
    expect(homeTipDue(['2026-12-20', '2026-12-20', '2026-12-21'])).toBe(false);
    expect(homeTipDue(['2026-12-20', '2026-12-21', '2026-12-23'])).toBe(true);
  });
});
