import { describe, expect, it } from 'vitest';
import { recommendStarter } from './starter';

const plans = [
  { slug: 'boxing-basics', category_id: 'boxing' },
  { slug: 'sc-athletic-base', category_id: 'sc' },
];
const live = [{ id: 'boxing' }, { id: 'gym' }, { id: 'sc' }];

describe('recommendStarter', () => {
  it('picks the plan for the first chosen sport, in library order', () => {
    expect(recommendStarter(['sc', 'boxing'], live, plans)?.slug).toBe('boxing-basics');
  });
  it('skips a chosen sport that has no ready plan yet', () => {
    expect(recommendStarter(['gym', 'sc'], live, plans)?.slug).toBe('sc-athletic-base');
  });
  it('suggests nothing when no chosen sport has a plan', () => {
    expect(recommendStarter(['gym'], live, plans)).toBeNull();
  });
  it('falls back to the first ready plan when no sport was chosen', () => {
    expect(recommendStarter([], live, plans)?.slug).toBe('boxing-basics');
  });
});
