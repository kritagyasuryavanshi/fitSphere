import { describe, expect, it } from 'vitest';
import { ASK_AI_VISIBLE, athleteLinks, roleLinks } from './athlete-links';

describe('athlete links (M6-10)', () => {
  it('hide Ask AI while it is switched off, even with an AI provider set', () => {
    expect(ASK_AI_VISIBLE).toBe(false);
    for (const aiOn of [true, false]) {
      expect(athleteLinks(aiOn).map((l) => l.label)).toEqual(['Today', 'Explore', 'Train', 'Nutrition', 'Progress', 'Exercises', 'Form check', 'Coaching']);
    }
  });

  it('put five on the phone tab bar, each with an icon', () => {
    const tabs = athleteLinks(false).filter((l) => !l.desktop);
    expect(tabs.map((l) => l.href)).toEqual(['/today', '/learn', '/train', '/nutrition', '/progress']);
    expect(tabs.every((l) => l.icon)).toBe(true);
  });
});

describe('role links', () => {
  const hrefs = (...roles: string[]) => roleLinks(roles).map(([href]) => href);
  it('offer only the sides a person already has, and nothing to an athlete', () => {
    expect(hrefs('athlete')).toEqual([]);
    expect(hrefs('athlete', 'coach')).toEqual(['/coach', '/today']);
    expect(hrefs('coach')).toEqual(['/coach']);
    expect(hrefs('athlete', 'admin', 'reviewer')).toEqual(['/admin', '/review', '/today']);
    expect(hrefs()).toEqual([]);
  });
});
