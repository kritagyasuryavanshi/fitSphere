import { describe, expect, it } from 'vitest';
import { recommendStarter } from './starter';

const plans = [
  { slug: 'boxing-basics', category_id: 'boxing' },
  { slug: 'sc-athletic-base', category_id: 'sc' },
  { slug: 'gym-foundations', category_id: 'gym' },
];
const v2 = [
  { slug: 'boxing-basics', category_id: 'boxing' },
  { slug: 'gym-foundations', category_id: 'gym' },
  { slug: 'sc-build-your-base', category_id: 'sc' },
  { slug: 'sc-build-your-base-home', category_id: 'sc' },
];
const live = [{ id: 'boxing' }, { id: 'gym' }, { id: 'sc' }];
const pick = (category_id: string, answers: Record<string, unknown> = {}) => ({ category_id, answers });

// docs/plans/new-user-path.md, section 6.
describe('recommendStarter', () => {
  it('picks the plan for the first chosen sport, in library order', () => {
    expect(recommendStarter([pick('sc'), pick('boxing')], live, plans)?.plan.slug).toBe('boxing-basics');
  });
  it('gives a full-gym athlete Gym Foundations, and a home or bodyweight one S&C Athletic Base', () => {
    expect(recommendStarter([pick('gym', { place: 'full_gym' })], live, plans)?.plan.slug).toBe('gym-foundations');
    expect(recommendStarter([pick('gym', { place: 'home' })], live, plans)?.plan.slug).toBe('sc-athletic-base');
    expect(recommendStarter([pick('gym', { place: 'bodyweight' })], live, plans)?.plan.slug).toBe('sc-athletic-base');
  });
  it('shows "Find a coach" first to experienced boxers and lifters', () => {
    expect(recommendStarter([pick('boxing', { experience: 'competes' })], live, plans)?.coachFirst).toBe(true);
    expect(recommendStarter([pick('boxing', { experience: 'one_year' })], live, plans)?.coachFirst).toBe(true);
    expect(recommendStarter([pick('boxing', { experience: 'new' })], live, plans)?.coachFirst).toBe(false);
    expect(recommendStarter([pick('gym', { place: 'full_gym', lifting: '3_plus' })], live, plans)?.coachFirst).toBe(true);
    expect(recommendStarter([pick('gym', { place: 'full_gym', lifting: '1_to_3' })], live, plans)?.coachFirst).toBe(false);
  });
  it('skips a chosen sport that has no ready plan yet', () => {
    expect(recommendStarter([pick('gym'), pick('sc')], live, plans.slice(0, 2))?.plan.slug).toBe('sc-athletic-base');
  });
  it('suggests nothing when no chosen sport has a plan', () => {
    expect(recommendStarter([pick('gym')], live, plans.slice(0, 1))).toBeNull();
  });
  it('gives S&C athletes the home plan, unless they have a gym', () => {
    expect(recommendStarter([pick('sc')], live, v2)?.plan.slug).toBe('sc-build-your-base-home');
    expect(recommendStarter([pick('sc')], live, v2, ['gym'])?.plan.slug).toBe('sc-build-your-base');
    expect(recommendStarter([pick('sc'), pick('gym', { place: 'full_gym' })], live, v2)?.plan.slug).toBe('gym-foundations');
  });
  it('sends a home or bodyweight gym athlete to the S&C home plan', () => {
    expect(recommendStarter([pick('gym', { place: 'home' })], live, v2)?.plan.slug).toBe('sc-build-your-base-home');
    expect(recommendStarter([pick('gym', { place: 'bodyweight' })], live, v2, ['gym'])?.plan.slug).toBe('sc-build-your-base-home');
  });
  it('uses the gym S&C plan when a full-gym athlete also picked S&C first', () => {
    const scFirst = [{ id: 'sc' }, { id: 'gym' }];
    expect(recommendStarter([pick('sc'), pick('gym', { place: 'full_gym' })], scFirst, v2)?.plan.slug).toBe('sc-build-your-base');
  });
  it('never swaps a home athlete onto the barbell plan, or back, when one version is not ready', () => {
    const gymOnly = v2.filter((p) => p.slug !== 'sc-build-your-base-home');
    expect(recommendStarter([pick('sc')], live, gymOnly)).toBeNull();
    expect(recommendStarter([pick('gym', { place: 'home' })], live, gymOnly)).toBeNull();
    const homeOnly = v2.filter((p) => p.slug !== 'sc-build-your-base');
    expect(recommendStarter([pick('sc')], live, homeOnly, ['gym'])).toBeNull();
  });
  it('falls back to the first ready plan when no sport was chosen', () => {
    expect(recommendStarter([], live, plans)).toEqual({ plan: plans[0], coachFirst: false });
  });
});
