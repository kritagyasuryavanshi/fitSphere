/** Picks n items, one per discipline (body part) first, then repeats in their order. */
export function onePerGroup<T extends { discipline: string }>(items: T[], n: number): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const rest: T[] = [];
  for (const i of items) {
    (seen.has(i.discipline) ? rest : first).push(i);
    seen.add(i.discipline);
  }
  return [...first, ...rest].slice(0, n);
}
