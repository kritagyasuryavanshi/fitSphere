import { cookies } from 'next/headers';

// The free plan a visitor chose before signing in, kept while they sign in (email or Google) and finish sign-up, so
// they come back to it. It only brings them back: the person still presses Start, and the database checks the plan.
const NAME = 'start_plan';
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const valid = (slug: string) => slug.length <= 80 && SLUG.test(slug);

export async function rememberPlan(slug: string) {
  if (!valid(slug)) return;
  (await cookies()).set(NAME, slug, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 });
}

export async function pendingPlan(): Promise<string | null> {
  const slug = (await cookies()).get(NAME)?.value ?? '';
  return valid(slug) ? slug : null;
}

export async function forgetPlan() {
  (await cookies()).delete(NAME);
}
