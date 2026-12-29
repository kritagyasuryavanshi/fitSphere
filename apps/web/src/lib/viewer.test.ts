import { beforeEach, describe, expect, it, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('next/server', () => ({ connection: vi.fn() }));
vi.mock('./supabase/server', () => ({ supabaseServer: vi.fn() }));

import { pendingJoin, rememberJoin } from './pending-join';
import { pendingPlan, rememberPlan } from './pending-plan';
import { homeAfterSignIn, type Role } from './viewer';

const CODE = '0123456789abcdef0123456789abcdef';

/** Answers only the three reads of readAccount. Anything else, such as an rpc that joins or starts, throws. */
function client({ done = true, roles = ['athlete'] as Role[] } = {}) {
  const rows: Record<string, unknown> = {
    profiles: { display_name: 'Kabir', date_of_birth: '1998-06-12' },
    user_roles: roles.map((role) => ({ role })),
    athlete_basics: done ? { user_id: 'u1' } : null,
  };
  const from = (table: string) => {
    const result = { data: rows[table], error: null };
    return { select: () => ({ eq: () => Object.assign(Promise.resolve(result), { maybeSingle: async () => result }) }) };
  };
  return { from } as unknown as Parameters<typeof homeAfterSignIn>[0];
}

describe('homeAfterSignIn', () => {
  beforeEach(() => jar.clear());

  it('opens the plan chosen as a guest once, not at every sign-in that day', async () => {
    await rememberPlan('boxing-foundations');
    expect(await homeAfterSignIn(client(), 'u1')).toBe('/start/boxing-foundations');
    expect(await homeAfterSignIn(client(), 'u1')).toBe('/today');
  });

  it('keeps the plan while sign-up is unfinished, so the last step can show it', async () => {
    await rememberPlan('boxing-foundations');
    expect(await homeAfterSignIn(client({ done: false }), 'u1')).toBe('/welcome/2');
    expect(await pendingPlan()).toBe('boxing-foundations');
  });

  it('puts a coach’s invite before the plan, and only opens the invite page', async () => {
    await rememberPlan('boxing-foundations');
    await rememberJoin(CODE);
    expect(await pendingJoin()).toBe(CODE);
    // The client has no rpc, so joining here would throw.
    expect(await homeAfterSignIn(client(), 'u1')).toBe(`/join/${CODE}`);
  });

  it('never sends someone without the athlete role to a plan', async () => {
    await rememberPlan('boxing-foundations');
    expect(await homeAfterSignIn(client({ roles: ['reviewer'] }), 'u1')).toBe('/review');
  });
});
