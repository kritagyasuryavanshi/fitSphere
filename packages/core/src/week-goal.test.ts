import { describe, expect, it } from 'vitest';
import { nextSessionDate, weekProgress } from './schedule';

describe('weekProgress (new-user path M6, the weekly goal ring)', () => {
  // 2026-12-09 is a Wednesday; its week runs Monday 7 to Sunday 13 December.
  it('counts the days with a finished session this calendar week, against a goal of 3', () => {
    expect(weekProgress(['2026-12-07', '2026-12-09', '2026-12-09', '2026-12-06', '2026-12-14'], '2026-12-09')).toEqual({ done: 2, goal: 3 });
  });
  it('can pass the goal', () => {
    expect(weekProgress(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'], '2026-12-10')).toEqual({ done: 4, goal: 3 });
  });
  it('starts each week at zero', () => {
    expect(weekProgress(['2026-12-13'], '2026-12-14')).toEqual({ done: 0, goal: 3 });
  });
  it('asks no more than the days that have a session this week', () => {
    expect(weekProgress([], '2026-12-10', 1)).toEqual({ done: 0, goal: 1 });
    expect(weekProgress([], '2026-12-10', 5)).toEqual({ done: 0, goal: 3 });
  });
  it('keeps the goal of 3 in a week with nothing planned', () => {
    expect(weekProgress([], '2026-12-10', 0)).toEqual({ done: 0, goal: 3 });
  });
  it('follows the days a week the athlete chose, and still asks no more than the plan has', () => {
    expect(weekProgress([], '2026-12-10', undefined, 2)).toEqual({ done: 0, goal: 2 });
    expect(weekProgress([], '2026-12-10', 0, 4)).toEqual({ done: 0, goal: 4 });
    expect(weekProgress([], '2026-12-10', 3, 5)).toEqual({ done: 0, goal: 3 });
    expect(weekProgress([], '2026-12-10', 5, 2)).toEqual({ done: 0, goal: 2 });
  });
});

describe('nextSessionDate', () => {
  const plan = { id: 'p', startDate: '2026-12-07', weeks: 1, sessions: [{ week: 1, day: 1, position: 1 }, { week: 1, day: 3, position: 1 }, { week: 1, day: 5, position: 1 }] };
  it('finds the next day after a date with a session', () => {
    expect(nextSessionDate([plan], '2026-12-07')).toBe('2026-12-09');
    expect(nextSessionDate([plan], '2026-12-09')).toBe('2026-12-11');
  });
  it('gives null after the plan ends', () => {
    expect(nextSessionDate([plan], '2026-12-11')).toBeNull();
  });
});
