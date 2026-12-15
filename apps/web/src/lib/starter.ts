// Which free FitSphere plan to suggest to a new athlete (docs/plans/new-user-path.md, section 6).

type Pick = { category_id: string; answers: unknown };
const answer = (answers: unknown, key: string) => (answers && typeof answers === 'object' ? (answers as Record<string, unknown>)[key] : undefined);

/**
 * The ready plan for the first chosen sport that has one, in library order; with no sport chosen, the first ready plan.
 * Gym at home or bodyweight only gets the home S&C plan. S&C gets its home plan too, unless the athlete has a gym
 * (Gym access in step 2, or a full gym for Gym). coachFirst: an experienced boxer or lifter sees "Find a coach" first.
 */
export function recommendStarter<P extends { category_id: string; slug: string }>(chosen: Pick[], live: { id: string }[], plans: P[], equipment: string[] = []): { plan: P; coachFirst: boolean } | null {
  if (!chosen.length) return plans[0] ? { plan: plans[0], coachFirst: false } : null;
  const hasGym = equipment.includes('gym') || chosen.some((c) => c.category_id === 'gym' && answer(c.answers, 'place') === 'full_gym');
  // A home S&C plan's slug ends in -home. Only the old single plan may stand in for either, never the other version.
  const sc = (home: boolean) =>
    plans.find((p) => p.category_id === 'sc' && p.slug !== 'sc-athletic-base' && p.slug.endsWith('-home') === home) ?? plans.find((p) => p.slug === 'sc-athletic-base');
  for (const sport of live) {
    const pick = chosen.find((c) => c.category_id === sport.id);
    if (!pick) continue;
    const homeGym = sport.id === 'gym' && ['home', 'bodyweight'].includes(String(answer(pick.answers, 'place')));
    const plan = homeGym ? sc(true) : sport.id === 'sc' ? sc(!hasGym) : plans.find((p) => p.category_id === sport.id);
    if (!plan) continue;
    const coachFirst = ['one_year', 'competes'].includes(String(answer(pick.answers, 'experience'))) || answer(pick.answers, 'lifting') === '3_plus';
    return { plan, coachFirst };
  }
  return null;
}
