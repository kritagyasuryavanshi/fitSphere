import { describe, expect, it } from 'vitest';
import { ASK_AI_VISIBLE, athleteLinks } from './athlete-links';

describe('athlete links (M6-10)', () => {
  it('hide Ask AI while it is switched off, even with an AI provider set', () => {
    expect(ASK_AI_VISIBLE).toBe(false);
    expect(athleteLinks(true).map((l) => l.label)).toEqual(['Today', 'Learn', 'Exercises', 'Nutrition', 'Form check', 'Progress', 'Coaching']);
    expect(athleteLinks(false).map((l) => l.label)).toEqual(['Today', 'Learn', 'Exercises', 'Nutrition', 'Form check', 'Progress', 'Coaching']);
  });
});
