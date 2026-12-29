import { programDay } from '@fitsphere/core';

/** Where an athlete is in a program. A membership stays open after the last week, so "finished" is worked out from the dates. */
export function planStage(startDate: string, weeks: number | null | undefined, today: string): { stage: 'active' | 'finished'; label: string } {
  const at = weeks ? programDay(startDate, weeks, today) : null;
  if (at) return { stage: 'active', label: `wk ${at.week}` };
  return weeks && startDate <= today ? { stage: 'finished', label: 'finished' } : { stage: 'active', label: 'not started' };
}

/** The owner's list: coaches with athletes now, and the rest. */
export function splitCoaches<C extends { athletes: number; suspended: boolean }>(coaches: C[]): { coaching: C[]; idle: C[] } {
  const now = (c: C) => c.athletes > 0 && !c.suspended;
  return { coaching: coaches.filter(now), idle: coaches.filter((c) => !now(c)) };
}
