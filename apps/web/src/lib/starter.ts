// Which free FitSphere plan to suggest to a new athlete (docs/plans/new-user-path.md, section 6).

/**
 * The ready plan for the first chosen sport that has one, in library order. With no sport chosen, the first ready plan.
 * shortcut: one plan per sport and no level rules yet; add "Find a coach first" for experienced athletes with Gym and S&C plans (M7).
 */
export function recommendStarter<P extends { category_id: string }>(chosen: string[], live: { id: string }[], plans: P[]): P | null {
  if (!chosen.length) return plans[0] ?? null;
  for (const sport of live) {
    if (!chosen.includes(sport.id)) continue;
    const plan = plans.find((p) => p.category_id === sport.id);
    if (plan) return plan;
  }
  return null;
}
