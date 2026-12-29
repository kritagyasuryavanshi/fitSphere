import { beforeEach, describe, expect, it, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

import { forgetPlan, pendingPlan, rememberPlan } from './pending-plan';

describe('the plan chosen before sign-in', () => {
  beforeEach(() => jar.clear());

  it('comes back until it is forgotten', async () => {
    await rememberPlan('boxing-foundations');
    expect(await pendingPlan()).toBe('boxing-foundations');
    await forgetPlan();
    expect(await pendingPlan()).toBeNull();
  });

  it('never keeps or returns anything that is not a plan slug, so it cannot redirect elsewhere', async () => {
    for (const bad of ['', '//evil.example', '../account/delete', 'a/b', 'A b', 'x'.repeat(81)]) {
      await rememberPlan(bad);
      expect(jar.size, bad).toBe(0);
      jar.set('start_plan', bad);
      expect(await pendingPlan(), bad).toBeNull();
      jar.clear();
    }
  });
});
