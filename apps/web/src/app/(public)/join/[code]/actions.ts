'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { INVITE_CODE } from '@/lib/invite-code';
import { forgetJoin, rememberJoin } from '@/lib/pending-join';
import { forgetPlan } from '@/lib/pending-plan';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer } from '@/lib/viewer';

export type JoinState = { error?: string };

const messages: Record<string, string> = {
  invite_inactive: 'This invite link is no longer active. Ask your coach for a new one.',
  not_published: 'This program is not open yet. Ask your coach when it starts.',
  own_program: 'This is your own program, so you cannot join it.',
  removed_from_program: 'Your coach removed you from this program, so this link does not work for you.',
};

/** Come back to this invite after sign-in. It replaces a free plan chosen earlier. */
async function chooseInvite(code: string) {
  await rememberJoin(code);
  await forgetPlan();
}

/** A guest goes to sign in or sign up, and comes back to this invite afterwards. */
export async function signInToJoin(formData: FormData): Promise<void> {
  const code = String(formData.get('code') ?? '');
  if (INVITE_CODE.test(code)) await chooseInvite(code);
  redirect('/sign-in');
}

/** Join through an invite link. The database checks the link, the sign-up and the program again. */
export async function joinProgram(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const code = String(formData.get('code') ?? '');
  if (!INVITE_CODE.test(code)) return { error: messages.invite_inactive };
  const viewer = await getViewer();
  if (!viewer || viewer.nextStep) {
    await chooseInvite(code);
    redirect(viewer?.nextStep ?? '/sign-in');
  }
  // Today needs the athlete role; the database checks it again in join_program.
  if (!viewer.roles.includes('athlete')) return { error: 'Programs are for athlete accounts. This account cannot train in one.' };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('join_program', { code });
  if (error) {
    const known = Object.keys(messages).find((k) => error.message.includes(k));
    if (!known) console.error('join_program failed', error.code, error.message);
    return { error: known ? messages[known] : 'We could not add you to this program. Try again.' };
  }
  await forgetJoin();
  await forgetPlan();
  // The page reads the enrollment and shows "You are in".
  revalidatePath(`/join/${code}`);
  redirect(`/join/${code}`);
}
