'use server';

import { redirect } from 'next/navigation';
import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';

/** Takes a coach's video down at once; the daily job deletes the file. The database logs it and closes its reports. */
export async function removeCoachVideo(formData: FormData): Promise<void> {
  await requireRole('admin');
  const item = String(formData.get('item') ?? '');
  if (!isUuid(item)) redirect('/admin/videos');
  const { error } = await (await supabaseServer()).rpc('remove_video', { item });
  if (error) console.error('remove_video failed', error.code, error.message);
  redirect(`/admin/videos?${error ? 'error' : 'removed'}=1`);
}
