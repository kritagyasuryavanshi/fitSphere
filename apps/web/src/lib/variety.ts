/** Picks n items, one per main muscle first, then repeats in their order. Items with no muscles are each their own group. */
export function onePerMuscle<T extends { slug: string; worked: { id: string; primary: boolean }[] }>(items: T[], n: number): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const rest: T[] = [];
  for (const i of items) {
    const main = i.worked.find((m) => m.primary)?.id ?? `none:${i.slug}`;
    (seen.has(main) ? rest : first).push(i);
    seen.add(main);
  }
  return [...first, ...rest].slice(0, n);
}
