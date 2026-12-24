/** What Today says after missed sessions. `pick`: the one to do now; null when today's own session comes first. */
export type Comeback<S> = { pick: S | null; ease: boolean };

/**
 * One next step after a miss, never a pile to catch up on. Today's session comes first; on a free day, the newest missed
 * session that can be played. `missed` is newest first. `trainedLately`: any session finished in the last 7 days or today.
 */
export function comeback<S extends { playable: boolean }>({ missed, openToday, trainedLately }: { missed: S[]; openToday: boolean; trainedLately: boolean }): Comeback<S> | null {
  if (!missed.length) return null;
  const pick = openToday ? null : (missed.find((s) => s.playable) ?? null);
  if (!openToday && !pick) return null;
  return { pick, ease: !trainedLately && missed.length >= 2 };
}
