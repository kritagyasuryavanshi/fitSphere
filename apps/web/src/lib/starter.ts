// Which free FitSphere plan to suggest to a new athlete (docs/plans/new-user-path.md, section 6).
// Only plans we have reviewed, and only when they fit the sign-up answers. When none fits, the screen says so and why.

type Pick = { category_id: string; answers: unknown };
export type Place = 'full_gym' | 'home' | 'bodyweight';
export type Fit = 'match' | 'close' | 'none';
/** What the athlete told us in step 2. An answer that is missing never rules a plan out. */
export type Basics = { days?: number | null; equipment?: string[]; limits?: boolean };
export type Suggestion<P> = { plan: P | null; fit: Fit; notes: string[]; coachFirst: boolean };

const HOME = 'sc-build-your-base-home';
const BARBELL = 'sc-build-your-base';
const GYM = 'gym-foundations-v2';
const BOXING = 'boxing-foundations';

// What each ready plan asks for, as its own summary says. Keep in step with the starter plan migrations: a plan that
// is not listed here is still on /start, but it is never suggested, because we cannot tell whom it fits.
const FACTS: Record<string, { days: number; min: number; max: number; needs: 'nothing' | 'weight' | 'gym' }> = {
  [BOXING]: { days: 3, min: 35, max: 45, needs: 'nothing' },
  [HOME]: { days: 3, min: 30, max: 45, needs: 'weight' },
  [BARBELL]: { days: 3, min: 45, max: 60, needs: 'gym' },
  [GYM]: { days: 3, min: 35, max: 55, needs: 'gym' },
};
const NEEDS = { nothing: 'No equipment', weight: 'One dumbbell, kettlebell or loaded backpack', gym: 'Full gym' };

/** The plan in one line, for the plan cards. */
export function planFacts(slug: string): string | null {
  const f = Object.hasOwn(FACTS, slug) ? FACTS[slug]! : null;
  return f && `${f.days} days a week · ${f.min} to ${f.max} min · ${NEEDS[f.needs]}`;
}

const answer = (answers: unknown, key: string) => (answers && typeof answers === 'object' ? (answers as Record<string, unknown>)[key] : undefined);
export const isPlace =(v: unknown): v is Place => v === 'full_gym' || v === 'home' || v === 'bodyweight';

/**
 * Where this athlete trains for a sport: that sport's answer, then the other strength sport's, then the equipment list.
 * When step 2 (equipment) and step 3 (place) disagree, step 3 wins: it asks about this training, and comes later.
 * Null when neither was asked. An empty equipment list is an answer: step 2 says to leave it empty for "nothing".
 */
function placeFor(sport: string, chosen: Pick[], equipment: string[] | undefined): Place | null {
  const said = [sport, 'gym', 'sc'].map((id) => answer(chosen.find((c) => c.category_id === id)?.answers, 'place')).find(isPlace);
  if (said) return said;
  if (!equipment) return null;
  return equipment.includes('gym') ? 'full_gym' : equipment.includes('weights') ? 'home' : 'bodyweight';
}

/** The time for one session. Step 2 saves the same time on every sport. */
const minutesOf = (chosen: Pick[]) => Number(chosen.map((c) => answer(c.answers, 'minutes')).find(Boolean)) || null;

/** The plans that suit a sport, best first. A person without a gym never gets a gym plan here. */
function candidates(sport: string, place: Place | null, goal: unknown): string[] {
  if (sport === 'boxing') return [BOXING];
  if (sport !== 'gym' && sport !== 'sc') return [];
  if (place !== 'full_gym') return [HOME];
  if (goal === 'muscle') return [GYM, BARBELL];
  if (goal === 'strength' || goal === 'fitness') return [BARBELL, GYM];
  return sport === 'sc' ? [BARBELL, GYM] : [GYM, BARBELL];
}

/** How well one plan fits the answers. "none" lists what rules it out; "close" lists what the athlete should know. */
export function planFit(slug: string, sport: string, chosen: Pick[], basics: Basics): { fit: Fit; notes: string[] } {
  if (!Object.hasOwn(FACTS, slug)) return { fit: 'none', notes: [] };
  const plan = FACTS[slug]!;
  const place = placeFor(sport, chosen, basics.equipment);
  const days = basics.days ?? null;
  const minutes = minutesOf(chosen);
  const own = chosen.find((c) => c.category_id === sport)?.answers;
  const strength = sport === 'gym' || sport === 'sc';

  const blocked: string[] = [];
  if (days !== null && days < plan.days) blocked.push(`It needs ${plan.days} days a week, and you have ${days}.`);
  if (minutes !== null && minutes < plan.min) blocked.push(`Its sessions take ${plan.min} to ${plan.max} minutes, and you have ${minutes}.`);
  if (plan.needs === 'gym' && place !== 'full_gym') blocked.push('It needs a full gym.');
  // A blocker, not a tip: someone who trains with bodyweight only is never told to get a weight.
  if (plan.needs === 'weight' && place === 'bodyweight') blocked.push('It uses weights, and you train with bodyweight only.');
  if (blocked.length) return { fit: 'none', notes: blocked };

  const notes: string[] = [];
  if (days !== null && days > plan.days)
    notes.push(`It uses ${plan.days} of your ${days} days. We have no reviewed ${days}-day plan${strength && place === 'full_gym' && days === 4 ? ', such as upper/lower,' : ''} yet.`);
  if (minutes !== null && minutes < plan.max) notes.push(`Sessions take ${plan.min} to ${plan.max} minutes, so some run past your ${minutes}.`);
  if (plan.needs === 'weight' && place === null) notes.push('You need one dumbbell, a kettlebell or a loaded backpack.');
  const wants = answer(own, 'wants');
  const goals = [answer(own, 'goal'), ...(Array.isArray(wants) ? wants : [])];
  if (goals.includes('fat_loss') || goals.includes('weight_loss')) notes.push('It is a general training plan, not a weight-loss program.');
  if (goals.includes('sparring')) notes.push('It teaches the basics and has no sparring.');
  if (basics.limits) notes.push('It is not adjusted for the injury or limit you told us about. Read each move first, skip what hurts, and ask a doctor or physio if you are not sure.');
  return { fit: notes.length ? 'close' : 'match', notes };
}

/** Whether one session of a reviewed plan suits the time and place someone has right now. "long" may run past the time. */
export function sessionFit(slug: string, minutes: number, place: Place): 'fits' | 'long' | null {
  if (!Object.hasOwn(FACTS, slug)) return null;
  const f = FACTS[slug]!;
  if (minutes < f.min || (f.needs === 'gym' && place !== 'full_gym') || (f.needs === 'weight' && place === 'bodyweight')) return null;
  return minutes < f.max ? 'long' : 'fits';
}

/** What Workout Now starts from: the sign-up answers, and no equipment when nothing was said. */
export function trainingDefaults(chosen: Pick[], equipment: string[] | undefined): { minutes: number; place: Place } {
  return { minutes: minutesOf(chosen) ?? 45, place: placeFor('gym', chosen, equipment) ?? 'bodyweight' };
}

const RANK: Record<Fit, number> = { match: 0, close: 1, none: 2 };

/** True when a typical session, halfway between the plan's shortest and longest, runs past the time the athlete has. */
function runsLong(slug: string, minutes: number | null): boolean {
  const f = Object.hasOwn(FACTS, slug) ? FACTS[slug]! : null;
  return !!f && minutes !== null && minutes < (f.min + f.max) / 2;
}

/**
 * The ready plan that best fits the answers, across the chosen sports in library order; with no sport chosen, the first
 * ready plan. Every plan that suits a sport is checked before one is picked: the best fit first, then one whose typical
 * session fits the time, and only then the athlete's goal. plan is null when nothing fits, and notes then say why.
 * coachFirst: an experienced boxer or lifter should know that these are beginner plans.
 */
export function recommendStarter<P extends { category_id: string; slug: string }>(chosen: Pick[], live: { id: string }[], plans: P[], basics: Basics = {}): Suggestion<P> {
  const first = plans[0];
  const sports = chosen.length ? live.map((s) => s.id).filter((id) => chosen.some((c) => c.category_id === id)) : first ? [first.category_id] : [];
  const options = sports.flatMap((sport) => {
    const own = chosen.find((c) => c.category_id === sport)?.answers;
    const slugs = chosen.length ? candidates(sport, placeFor(sport, chosen, basics.equipment), answer(own, 'goal')) : [first!.slug];
    const coachFirst = ['one_year', 'competes'].includes(String(answer(own, 'experience'))) || answer(own, 'lifting') === '3_plus';
    const minutes = minutesOf(chosen);
    return slugs
      .flatMap((slug) => plans.find((p) => p.slug === slug) ?? [])
      .map((plan) => ({ plan, coachFirst, ...planFit(plan.slug, sport, chosen, basics) }))
      .sort((a, b) => RANK[a.fit] - RANK[b.fit] || Number(runsLong(a.plan.slug, minutes)) - Number(runsLong(b.plan.slug, minutes)))
      .slice(0, 1);
  });
  // Sort is stable, so equal fits keep the library order.
  const best = options.sort((a, b) => RANK[a.fit] - RANK[b.fit])[0];
  if (!best) return { plan: null, fit: 'none', notes: ['There is no reviewed plan for your sport and equipment yet.'], coachFirst: false };
  if (best.fit === 'none') return { plan: null, fit: 'none', notes: [`Our closest plan does not fit. ${best.notes.join(' ')}`.trim()], coachFirst: best.coachFirst };
  return best;
}
