import { cookies } from 'next/headers';
import { INVITE_CODE } from './invite-code';

// The coach's invite a person is joining through, kept while they sign in and finish sign-up. Step 1 passes it to the
// database, which decides whether it opens the beta gate, and they come back to the invite page at the end.
const NAME = 'join_code';

export async function rememberJoin(code: string) {
  (await cookies()).set(NAME, code, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 });
}

export async function pendingJoin(): Promise<string | null> {
  const code = (await cookies()).get(NAME)?.value ?? '';
  return INVITE_CODE.test(code) ? code : null;
}

export async function forgetJoin() {
  (await cookies()).delete(NAME);
}
