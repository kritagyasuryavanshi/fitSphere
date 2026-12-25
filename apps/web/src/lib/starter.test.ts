import { describe, expect, it } from 'vitest';
import { planFacts, planFit, recommendStarter } from './starter';

// The plans that are ready today, in the order the database returns them.
const plans = [
  { slug: 'boxing-foundations', category_id: 'boxing' },
  { slug: 'gym-foundations-v2', category_id: 'gym' },
  { slug: 'sc-build-your-base', category_id: 'sc' },
  { slug: 'sc-build-your-base-home', category_id: 'sc' },
];
const live = [{ id: 'boxing' }, { id: 'gym' }, { id: 'sc' }];
const pick = (category_id: string, answers: Record<string, unknown> = {}) => ({ category_id, answers });
const suggest = (chosen: ReturnType<typeof pick>[], basics = {}, from = plans) => {
  const { plan, ...rest } = recommendStarter(chosen, live, from, basics);
  return { slug: plan?.slug ?? null, ...rest };
};

describe('recommendStarter', () => {
  it('matches a 3-day full-gym beginner to Gym Foundations', () => {
    expect(suggest([pick('gym', { goal: 'muscle', place: 'full_gym', lifting: 'new', minutes: '60' })], { days: 3 })).toEqual({ slug: 'gym-foundations-v2', fit: 'match', notes: [], coachFirst: false });
  });

  it('follows the goal between the two gym plans', () => {
    for (const sport of ['gym', 'sc']) {
      expect(suggest([pick(sport, { goal: 'strength', place: 'full_gym' })], { days: 3 }).slug).toBe('sc-build-your-base');
      expect(suggest([pick(sport, { goal: 'muscle', place: 'full_gym' })], { days: 3 }).slug).toBe('gym-foundations-v2');
    }
  });

  it('never suggests a 3-day plan for 2 days, with or without a gym', () => {
    for (const place of ['bodyweight', 'home', 'full_gym']) {
      const s = suggest([pick('gym', { place })], { days: 2, equipment: ['gym', 'weights'] });
      expect(s.slug, place).toBeNull();
      expect(s.fit).toBe('none');
      expect(s.notes.join()).toContain('needs 3 days a week, and you have 2');
    }
  });

  it('says that a 4-day lifter gets a 3-day plan, because no upper/lower plan exists', () => {
    const s = suggest([pick('gym', { place: 'full_gym', lifting: '1_to_3' })], { days: 4 });
    expect([s.slug, s.fit]).toEqual(['gym-foundations-v2', 'close']);
    expect(s.notes.join()).toMatch(/3 of your 4 days.*no reviewed 4-day plan, such as upper\/lower/);
  });

  it('matches a boxer with no gear to Boxing Foundations', () => {
    expect(suggest([pick('boxing', { experience: 'new', wants: ['technique'] })], { days: 3, equipment: [] })).toEqual({ slug: 'boxing-foundations', fit: 'match', notes: [], coachFirst: false });
  });

  it('suggests nothing for 15 minutes, in any sport', () => {
    for (const sport of ['boxing', 'gym', 'sc']) {
      const s = suggest([pick(sport, { minutes: '15' })], { days: 3, equipment: ['gym'] });
      expect(s.slug, sport).toBeNull();
      expect(s.notes.join()).toContain('and you have 15');
    }
  });

  it('warns when some sessions run past the time given', () => {
    const s = suggest([pick('gym', { place: 'home', minutes: '30' })], { days: 3 });
    expect([s.slug, s.fit]).toEqual(['sc-build-your-base-home', 'close']);
    expect(s.notes.join()).toContain('some run past your 30');
  });

  it('never gives a gym plan to someone without a gym, even when it is the only one ready', () => {
    const gymOnly = plans.filter((p) => p.slug !== 'sc-build-your-base-home');
    expect(suggest([pick('gym', { place: 'home' })], { days: 3, equipment: ['gym'] }).slug).toBe('sc-build-your-base-home');
    for (const place of ['home', 'bodyweight']) {
      expect(suggest([pick('gym', { place })], { days: 3 }, gymOnly).slug).toBeNull();
    }
    expect(suggest([pick('sc')], { days: 3 }, gymOnly).slug).toBeNull();
  });

  it('never offers a bodyweight-only athlete a plan with weights, or tells them to get one', () => {
    expect(suggest([pick('gym', { place: 'home' })], { days: 3 }).fit).toBe('match');
    // Said in step 3, or by leaving the equipment list empty in step 2.
    for (const [answers, equipment] of [[{ place: 'bodyweight' }, undefined], [{}, []], [{}, ['gloves', 'rope']]] as const) {
      const s = suggest([pick('gym', answers)], { days: 3, equipment });
      expect([s.slug, s.fit]).toEqual([null, 'none']);
      expect(s.notes.join()).toContain('you train with bodyweight only');
      expect(s.notes.join()).not.toMatch(/dumbbell|kettlebell|backpack/);
    }
    // Boxing needs no gear, so it is still there for them.
    expect(suggest([pick('gym', { place: 'bodyweight' }), pick('boxing')], { days: 3 }).slug).toBe('boxing-foundations');
  });

  it('does not rule the home plan out when nobody asked about gear, but says what it needs', () => {
    const s = suggest([pick('gym')], { days: 3 });
    expect([s.slug, s.fit]).toEqual(['sc-build-your-base-home', 'close']);
    expect(s.notes.join()).toContain('You need one dumbbell');
  });

  it('follows the place from step 3 when the equipment from step 2 disagrees', () => {
    const slug = (place: string, equipment: string[]) => suggest([pick('gym', { place })], { days: 3, equipment }).slug;
    expect(slug('bodyweight', ['gym', 'weights'])).toBeNull();
    expect(slug('home', ['gym'])).toBe('sc-build-your-base-home');
    expect(slug('home', [])).toBe('sc-build-your-base-home');
    expect(slug('full_gym', [])).toBe('gym-foundations-v2');
    expect(planFit('sc-build-your-base-home', 'sc', [pick('gym', { place: 'bodyweight' })], { days: 3, equipment: ['weights'] }).fit).toBe('none');
  });

  it('checks every gym plan before picking, so a shorter one that fits beats the goal’s first choice', () => {
    const strength = (minutes: string) => suggest([pick('gym', { goal: 'strength', place: 'full_gym', minutes })], { days: 3 });
    // The barbell plan takes 45 to 60 minutes: impossible in 40, and nearly always over in 45.
    for (const minutes of ['40', '45']) expect([strength(minutes).slug, strength(minutes).fit], minutes).toEqual(['gym-foundations-v2', 'close']);
    expect(strength('60')).toMatchObject({ slug: 'sc-build-your-base', fit: 'match' });
    expect(strength('30').slug).toBeNull();
  });

  it('reads the place from the equipment list when the sport has no answer', () => {
    expect(suggest([pick('sc')], { days: 3, equipment: ['gym'] }).slug).toBe('sc-build-your-base');
    expect(suggest([pick('sc')], { days: 3, equipment: ['weights'] })).toMatchObject({ slug: 'sc-build-your-base-home', fit: 'match' });
  });

  it('takes the best fit across sports, then the library order', () => {
    expect(suggest([pick('sc'), pick('boxing')], { days: 3 }).slug).toBe('boxing-foundations');
    expect(suggest([pick('boxing', { wants: ['sparring'] }), pick('gym', { place: 'full_gym' })], { days: 3 }).slug).toBe('gym-foundations-v2');
  });

  it('flags experience, an injury note and goals the plan does not cover', () => {
    expect(suggest([pick('boxing', { experience: 'competes' })]).coachFirst).toBe(true);
    expect(suggest([pick('gym', { place: 'full_gym', lifting: '3_plus' })]).coachFirst).toBe(true);
    expect(suggest([pick('gym', { place: 'full_gym' })], { limits: true }).notes.join()).toContain('not adjusted for the injury');
    expect(suggest([pick('gym', { place: 'full_gym', goal: 'fat_loss' })]).notes.join()).toContain('not a weight-loss program');
  });

  it('suggests nothing for a sport with no plan, or a plan it knows nothing about', () => {
    expect(recommendStarter([pick('cricket')], [...live, { id: 'cricket' }], plans).plan).toBeNull();
    expect(suggest([pick('boxing')], {}, [{ slug: 'boxing-new', category_id: 'boxing' }]).slug).toBeNull();
    expect(suggest([], {}, []).slug).toBeNull();
  });

  it('falls back to the first ready plan when no sport was chosen, if it fits', () => {
    expect(suggest([]).slug).toBe('boxing-foundations');
    expect(suggest([], { days: 2 }).slug).toBeNull();
  });
});

describe('planFit', () => {
  it('checks a plan the athlete chose, not only the suggested one', () => {
    expect(planFit('gym-foundations-v2', 'gym', [pick('boxing')], { days: 3 })).toEqual({ fit: 'none', notes: ['It needs a full gym.'] });
    expect(planFit('gym-foundations-v2', 'gym', [pick('boxing')], { days: 3, equipment: ['gym'] }).fit).toBe('match');
  });
});

describe('planFacts', () => {
  it('sums a plan up, and says nothing about one it does not know', () => {
    expect(planFacts('boxing-foundations')).toBe('3 days a week · 35 to 45 min · No equipment');
    expect(planFacts('constructor')).toBeNull();
  });
});
