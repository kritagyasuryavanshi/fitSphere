export type LoggedSet = { reps: number; loadKg: number | null };
export type Target = { loadKg: number; change: 'increase' | 'keep' | 'max' };

/** The heaviest load a set log takes; the database checks the same limit. */
const MAX_LOAD_KG = 500;

/**
 * The load to try next time (M3-08), from last time's sets of the same exercise. The top of the rep range is the
 * coach's prescribed reps. If all the planned sets were done and every one reached it, add 2.5 kg to the heaviest
 * load used; otherwise keep that load. When the extra 2.5 kg would pass the log's limit, the change is 'max'. Only the planned sets count.
 * Bodyweight work (no load) has no target. Loads are rounded to two decimals, as the database stores them.
 */
export function nextTarget(topReps: number, plannedSets: number, logged: LoggedSet[]): Target | null {
  // Sets in set order; extra sets past the plan neither block the increase nor set its base.
  const sets = logged.slice(0, plannedSets);
  const loads = sets.map((s) => s.loadKg).filter((l): l is number => l !== null);
  if (!loads.length) return null;
  const heaviest = Math.max(...loads);
  const allHit = sets.length >= plannedSets && sets.every((s) => s.reps >= topReps);
  const cents = Math.round(heaviest * 100);
  if (!allHit) return { loadKg: cents / 100, change: 'keep' };
  if (cents + 250 > MAX_LOAD_KG * 100) return { loadKg: cents / 100, change: 'max' };
  return { loadKg: (cents + 250) / 100, change: 'increase' };
}

/** A percent of the best lift in 2.5 kg steps (a pair of 1.25 kg plates). Rounds down, so it is never heavier than planned; 2.5 kg at least. */
export const percentLoad = (percent: number, bestKg: number) => Math.max(2.5, Math.floor((percent * bestKg) / 250 + 1e-9) * 2.5);
