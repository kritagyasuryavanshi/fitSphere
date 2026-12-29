'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { forgetPlan, rememberPlan } from '@/lib/pending-plan';
import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer, homeFor } from '@/lib/viewer';

export type StartState = { error?: string };

const messages: Record<string, string> = {
  not_ready: 'This plan is not open yet. Try again soon.',
  not_starter: 'This plan cannot be started here.',
  not_athlete: 'Plans are for athlete accounts. This account cannot train in one.',
};

/** A visitor signs in or signs up, and comes back to this plan afterwards. Nothing is started for them. */
export async function signInToStart(formData: FormData): Promise<void> {
  await rememberPlan(String(formData.get('slug') ?? ''));
  redirect('/sign-in');
}

/** "Start on my own" at the end of sign-up: the person passes on the plan they chose earlier, so it does not come back. */
export async function startWithoutPlan(): Promise<void> {
  await forgetPlan();
  redirect(homeFor((await getViewer())?.roles ?? []));
}

/** Start a free FitSphere plan. The database checks the sign-up, the role and the plan again in start_starter. */
export async function startPlan(_prev: StartState, formData: FormData): Promise<StartState> {
  const program = String(formData.get('program') ?? '');
  if (!isUuid(program)) return { error: messages.not_starter };
  const viewer = await getViewer();
  if (!viewer || viewer.nextStep) {
    await rememberPlan(String(formData.get('slug') ?? ''));
    redirect(viewer?.nextStep ?? '/sign-in');
  }
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('start_starter', { program });
  if (error) {
    const known = Object.keys(messages).find((k) => error.message.includes(k));
    if (!known) console.error('start_starter failed', error.code, error.message);
    return { error: known ? messages[known] : 'We could not start this plan. Try again.' };
  }
  // The opt-in box: reminder emails, off unless ticked (new-user path M6). A failure here must not stop the start.
  if (formData.get('remind') === 'on') {
    const pref = await supabase.rpc('set_email_pref', { kind: 'session_reminder', enabled: true });
    if (pref.error) console.error('set_email_pref failed', pref.error.code, pref.error.message);
  }
  await forgetPlan();
  // Week 1, day 1 is today, so Today shows the first session.
  revalidatePath('/today');
  redirect('/today');
}
