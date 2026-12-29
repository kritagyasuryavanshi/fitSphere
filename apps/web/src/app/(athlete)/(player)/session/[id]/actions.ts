'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { whole } from '@/lib/program-draft';
import { isUuid } from '@/lib/programs';
import type { Op, SetValues } from '@/lib/session-log';
import { isIsoDate, isLoad } from '@/lib/session-player';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer, requireRole } from '@/lib/viewer';

export type DrillLog = { session: string; date: string; position: number; rounds: number | null; technique: number; effort: number; note: string };
export type ActionResult = { error: string } | { ok: true };

/** Saves one drill. The database checks the session is scheduled for this athlete on this date. */
export async function logDrill(input: DrillLog): Promise<ActionResult> {
  await requireRole('athlete');
  if (
    !isUuid(input.session) ||
    !isIsoDate(input.date) ||
    !whole(input.position, 1, 1000) ||
    !(input.rounds === null || whole(input.rounds, 0, 30)) ||
    !whole(input.technique, 1, 5) ||
    !whole(input.effort, 1, 10) ||
    typeof input.note !== 'string' ||
    input.note.length > 500
  ) {
    return { error: 'Pick a technique feel and an effort, and keep the note under 500 characters.' };
  }
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('log_drill', {
    session: input.session,
    on_date: input.date,
    item_position: input.position,
    rounds_done: input.rounds as number,
    technique: input.technique,
    effort: input.effort,
    note: input.note,
  });
  if (error) {
    if (error.message.includes('not_scheduled')) return { error: 'This session is no longer in your programs. Your earlier drills are saved.' };
    if (error.message.includes('bad_log')) return { error: 'Those numbers do not fit this drill. Check the rounds and try again.' };
    console.error('log_drill failed', error.code, error.message);
    return { error: 'We could not save this drill. Check your connection and try again.' };
  }
  revalidatePath('/today');
  revalidatePath(`/session/${input.session}`);
  return { ok: true };
}

/** retry: nothing is wrong with the set, so it waits and is sent again. */
export type SendResult = { ok: true } | { error: string; theirs?: SetValues | null } | { retry: 'signedOut' | 'account' | 'server' };

/**
 * Saves one set, or takes it back when `set` is null. The database checks the session is scheduled for this athlete on
 * this date. Safe to send twice: a set replaces itself. `athlete` is who logged it, because a set can wait in a browser
 * while another person signs in, and both can follow the same plan.
 */
export async function sendSet(athlete: string, op: Pick<Op, 'session' | 'date' | 'position' | 'setNo' | 'set' | 'seen'>): Promise<SendResult> {
  // Sent in the background, so an expired sign-in must not pull the athlete out of the workout.
  if (!(await getViewer())) return { retry: 'signedOut' };
  const viewer = await requireRole('athlete');
  if (viewer.userId !== athlete) return { retry: 'account' };
  const { set } = op;
  if (
    !isUuid(op.session) ||
    !isIsoDate(op.date) ||
    !whole(op.position, 1, 1000) ||
    !whole(op.setNo, 1, 20) ||
    !Array.isArray(op.seen) ||
    (set !== null &&
      (!whole(set.reps, 0, 200) || !(set.loadKg === null || (typeof set.loadKg === 'number' && isLoad(set.loadKg))) || !(set.rpe === null || whole(set.rpe, 1, 10))))
  ) {
    return { error: 'Enter reps from 0 to 200 and a load up to 500 kg with at most two decimals.' };
  }
  // Only the three numbers, in case an old browser copy holds more.
  const values = (v: SetValues | null) => v && { reps: v.reps, loadKg: v.loadKg, rpe: v.rpe };
  const { data, error } = await (await supabaseServer()).rpc('change_set', {
    session: op.session,
    on_date: op.date,
    item_position: op.position,
    set_no: op.setNo,
    change: values(set),
    seen: op.seen.map(values),
  });
  if (error) {
    if (error.message.includes('not_scheduled')) return { error: 'This session is no longer in your programs. Your earlier sets are saved.' };
    if (error.message.includes('bad_log')) return { error: 'Those numbers do not fit this set. Check them and try again.' };
    if (error.message.includes('already_finished')) return { error: 'This session is finished, so its sets can be corrected but not removed.' };
    console.error('change_set failed', error.code, error.message);
    return { retry: 'server' };
  }
  if (data) return { error: 'This set was changed on another phone or tab.', theirs: (data as { theirs: SetValues | null }).theirs };
  revalidatePath('/today');
  revalidatePath(`/session/${op.session}`);
  return { ok: true };
}

/** Saves the athlete's one-rep max for an exercise, which percent loads are worked out from. */
export async function saveLiftMax(session: string, item: string, kg: number): Promise<ActionResult> {
  await requireRole('athlete');
  if (!isUuid(session) || !isUuid(item) || typeof kg !== 'number' || !isLoad(kg) || kg === 0) return { error: 'Enter your best lift in kg, up to 500, with at most two decimals.' };
  const { error } = await (await supabaseServer()).rpc('save_lift_max', { item, max_kg: kg });
  if (error) {
    console.error('save_lift_max failed', error.code, error.message);
    return { error: 'We could not save your best lift. Check your connection and try again.' };
  }
  revalidatePath(`/session/${session}`);
  return { ok: true };
}

/** Marks the session done and opens its summary. openedAt is when the player opened, for the session's time. */
export async function finishSession(session: string, date: string, openedAt?: string): Promise<ActionResult> {
  await requireRole('athlete');
  if (!isUuid(session) || !isIsoDate(date)) return { error: 'We could not finish this session.' };
  const opened = openedAt && !Number.isNaN(Date.parse(openedAt)) ? new Date(openedAt).toISOString() : undefined;
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('finish_session', { session, on_date: date, opened_at: opened });
  if (error) {
    if (error.message.includes('nothing_logged')) return { error: 'Log at least one drill to finish the session.' };
    if (error.message.includes('not_scheduled')) return { error: 'This session is no longer in your programs.' };
    console.error('finish_session failed', error.code, error.message);
    return { error: 'We could not finish this session. Check your connection and try again.' };
  }
  revalidatePath('/today');
  revalidatePath(`/session/${session}`);
  redirect(`/session/${session}/done?date=${date}`);
}
