// Which free FitSphere plan to suggest to a new athlete (docs/plans/new-user-path.md, section 6).

type Pick = { category_id: string; answers: unknown };
const answer = (answers: unknown, key: string) => (answers && typeof answers === 'object' ? (answers as Record<string, unknown>)[key] : undefined);

/**
 * The ready plan for the first chosen sport that has one, in library order; with no sport chosen, the first ready plan.
 * Gym at home or bodyweight only gets the home-friendly S&C plan. coachFirst: an experienced boxer or lifter sees
 * "Find a coach" before the plan.
 */
export function recommendStarter<P extends { category_id: string }>(chosen: Pick[], live: { id: string }[], plans: P[]): { plan: P; coachFirst: boolean } | null {
  if (!chosen.length) return plans[0] ? { plan: plans[0], coachFirst: false } : null;
  for (const sport of live) {
    const pick = chosen.find((c) => c.category_id === sport.id);
    if (!pick) continue;
    const homeGym = sport.id === 'gym' && ['home', 'bodyweight'].includes(String(answer(pick.answers, 'place')));
    const plan = plans.find((p) => p.category_id === (homeGym ? 'sc' : sport.id));
    if (!plan) continue;
    const coachFirst = ['one_year', 'competes'].includes(String(answer(pick.answers, 'experience'))) || answer(pick.answers, 'lifting') === '3_plus';
    return { plan, coachFirst };
  }
  return null;
}
