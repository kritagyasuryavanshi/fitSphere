import { addDays } from '@fitsphere/core';

type Dated<S> = S & { date: string };
const dated = <S extends object>(due: (date: string) => S[], date: string): Dated<S>[] => due(date).map((s) => ({ ...s, date }));

/** Sessions the last 7 days scheduled, newest first. The caller drops the finished ones. */
export function pastSessions<S extends object>(due: (date: string) => S[], today: string): Dated<S>[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, -1 - i)).flatMap((date) => dated(due, date));
}

/** The next few sessions after today, within two weeks. */
export function nextSessions<S extends object>(due: (date: string) => S[], today: string, count = 3): Dated<S>[] {
  return Array.from({ length: 14 }, (_, i) => addDays(today, i + 1))
    .flatMap((date) => dated(due, date))
    .slice(0, count);
}
