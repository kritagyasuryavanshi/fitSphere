import { addDays, calendarWeek } from '@fitsphere/core';

/**
 * Finished sessions this week, and by the same weekday last week, so a part week is never set against a full one.
 * `days`: the date of each finished session. Null when last week has nothing to compare with.
 */
export function weekRecap(days: string[], today: string): { now: number; before: number; whole: number } | null {
  const monday = calendarWeek(today)[0]!.date;
  const between = (from: string, to: string) => days.filter((d) => d >= from && d <= to).length;
  const whole = between(addDays(monday, -7), addDays(monday, -1));
  return whole ? { now: between(monday, today), before: between(addDays(monday, -7), addDays(today, -7)), whole } : null;
}

/** The home-screen tip is for someone who came back: three separate training days. */
export const homeTipDue = (days: string[]) => new Set(days).size >= 3;
