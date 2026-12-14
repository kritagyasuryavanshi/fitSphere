'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { clipError, parseClock } from '@/lib/lesson-demo';
import { youtubeId } from '@/lib/lesson-draft';
import { supabaseServer } from '@/lib/supabase/server';
import { uploadLink, uploadsOn } from '@/lib/video-storage';
import { requireRole } from '@/lib/viewer';

export type LessonState = { error?: string; field?: string };

const uuid = /^[0-9a-f-]{36}$/;
const levels = ['beginner', 'intermediate', 'advanced'] as const;
const kinds = ['skill', 'drill', 'exercise'] as const;
// Free-text tags become slugs: "Heavy bag" -> heavy_bag.
const tags = (v: FormDataEntryValue | null) =>
  String(v ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40))
    .filter(Boolean);

const messages: Record<string, [string, string]> = {
  title_required: ['Give it a title.', 'title'],
  video_required: ['Add a video or a YouTube link.', 'video'],
  bad_upload: ['This upload is no longer there. Add the video again.', 'video'],
  bad_discipline: ['Choose what it trains.', 'discipline'],
  rate_limited: ['That is the limit for one day. Try again tomorrow.', ''],
  not_coach: ['Your coach account cannot add videos now.', ''],
  bad_tag: ['Use short words for equipment and skills, separated by commas.', 'equipment'],
  incomplete: ['Something on the Ready for review list is missing. Check each item and try again.', ''],
  not_editable: ['This lesson is in review or live, so it cannot change now.', ''],
  bad_clip: ['Check the clip start and end: the end comes after the start, within 2 minutes.', 'clip'],
  bad_demo: ["Keep to 4 key positions and 6 do/don't pairs, with short text.", 'positions'],
};

/** Save draft or Submit for review. The database checks ownership and completeness again. */
export async function saveLesson(_prev: LessonState, formData: FormData): Promise<LessonState> {
  await requireRole('coach');
  const id = String(formData.get('id') ?? '');
  const discipline = String(formData.get('discipline') ?? '');
  const kind = kinds.find((k) => k === formData.get('kind')) ?? 'skill';
  const level = levels.find((l) => l === formData.get('level')) ?? 'beginner';
  const link = String(formData.get('video') ?? '').trim();
  const upload = String(formData.get('upload') ?? '');
  const videoId = link && !upload ? youtubeId(link) : null;
  if (link && !upload && !videoId) return { error: 'This is not a YouTube link. Paste the link from the Share button.', field: 'video' };
  if (!uuid.test(discipline)) return { error: 'Choose a discipline.', field: 'discipline' };
  const clipStart = parseClock(String(formData.get('video_start') ?? ''));
  const clipEnd = parseClock(String(formData.get('video_end') ?? ''));
  const badClip = clipError(clipStart, clipEnd);
  if (badClip) return { error: badClip, field: 'clip' };
  const posAt = formData.getAll('pos_at').map((v) => parseClock(String(v)));
  if (posAt.some((v) => Number.isNaN(v))) return { error: 'Write position times as seconds or minutes:seconds, like 0:45.', field: 'positions' };
  const positions = formData.getAll('pos_label').map((label, i) => ({ label: String(label), cue: String(formData.getAll('pos_cue')[i] ?? ''), at: posAt[i] ?? null }));
  const faults = formData.getAll('fault_wrong').map((wrong, i) => ({ wrong: String(wrong), right: String(formData.getAll('fault_right')[i] ?? '') }));
  const minutes = Number(formData.get('duration') || 0);

  const supabase = await supabaseServer();
  const { data: saved, error } = await supabase.rpc('save_content_draft', {
    item: uuid.test(id) ? id : (null as unknown as string),
    discipline,
    kind,
    title: String(formData.get('title') ?? ''),
    summary: String(formData.get('summary') ?? ''),
    level,
    duration_min: Number.isInteger(minutes) && minutes >= 1 && minutes <= 240 ? minutes : (null as unknown as number),
    equipment: tags(formData.get('equipment')),
    supports: tags(formData.get('supports')),
    video_id: videoId as string,
    mistakes: String(formData.get('mistakes') ?? ''),
    safety: String(formData.get('safety') ?? ''),
    steps: formData.getAll('step').map(String),
    muscles: formData.getAll('muscle').map(String),
    prerequisites: formData.getAll('learn_first').map(String).filter((v) => uuid.test(v)),
  });
  const known = (e: { message: string }) => Object.keys(messages).find((k) => e.message.includes(k));
  if (error) {
    if (!known(error)) console.error('save_content_draft failed', error.code, error.message);
    const [message, field] = messages[known(error) ?? ''] ?? ['We could not save this. Try again.', ''];
    return { error: message, field };
  }
  const { error: demoError } = await supabase.rpc('save_content_demo', {
    item: saved,
    video_start: clipStart as number,
    video_end: clipEnd as number,
    positions,
    faults,
  });
  if (demoError) {
    if (!known(demoError)) console.error('save_content_demo failed', demoError.code, demoError.message);
    const [message, field] = messages[known(demoError) ?? ''] ?? ['We could not save the key positions. Try again.', ''];
    return { error: message, field };
  }
  const { error: uploadError } = await supabase.rpc('set_lesson_upload', { item: saved, upload: uuid.test(upload) ? upload : (null as unknown as string) });
  if (uploadError) {
    if (!known(uploadError)) console.error('set_lesson_upload failed', uploadError.code, uploadError.message);
    const [message, field] = messages[known(uploadError) ?? ''] ?? ['We could not save the video. Try again.', 'video'];
    return { error: message, field };
  }
  if (formData.get('intent') === 'submit') {
    const { error: submitError } = await supabase.rpc('submit_content', { item: saved });
    if (submitError) {
      const [message, field] = messages[known(submitError) ?? ''] ?? ['We could not submit this. Try again.', ''];
      return { error: message, field };
    }
    revalidatePath('/coach/lessons');
    redirect('/coach/lessons?submitted=1');
  }
  revalidatePath('/coach/lessons');
  redirect(`/coach/lessons/${saved}?saved=1`);
}

/** Books space for a video and returns a link the browser sends it to. The database checks the coach, the size and the space left. */
export async function startUpload(bytes: number, seconds: number): Promise<{ id: string; url: string } | { error: string }> {
  await requireRole('coach');
  if (!uploadsOn()) return { error: 'Uploads are not on yet. Use a YouTube link.' };
  const { data, error } = await (await supabaseServer()).rpc('start_video_upload', { bytes, seconds });
  if (!error) return { id: data, url: await uploadLink(data, bytes) };
  if (error.message.includes('storage_full')) return { error: 'The video space is full for now. Use a YouTube link.' };
  if (error.message.includes('bad_video')) return { error: 'This video is too long or too large. Pick a shorter one.' };
  const known = Object.keys(messages).find((k) => error.message.includes(k));
  if (!known) console.error('start_video_upload failed', error.code, error.message);
  return { error: messages[known ?? '']?.[0] ?? 'The upload did not start. Try again.' };
}

/** Saves a video for the coach's own athletes. It needs no review and never shows in the library. */
export async function saveCoachVideo(_prev: LessonState, formData: FormData): Promise<LessonState> {
  await requireRole('coach');
  const upload = String(formData.get('upload') ?? '');
  const link = String(formData.get('video') ?? '').trim();
  const videoId = link && !upload ? youtubeId(link) : null;
  if (link && !upload && !videoId) return { error: 'This is not a YouTube link. Paste the link from the Share button.', field: 'video' };
  const discipline = String(formData.get('discipline') ?? '');
  if (!uuid.test(discipline)) return { error: messages.bad_discipline![0], field: 'discipline' };
  const { error } = await (await supabaseServer()).rpc('save_coach_video', {
    discipline,
    title: String(formData.get('title') ?? ''),
    upload: uuid.test(upload) ? upload : (null as unknown as string),
    youtube: videoId as string,
  });
  if (error) {
    const known = Object.keys(messages).find((k) => error.message.includes(k));
    if (!known) console.error('save_coach_video failed', error.code, error.message);
    const [message, field] = messages[known ?? ''] ?? ['We could not save this. Try again.', ''];
    return { error: message, field };
  }
  revalidatePath('/coach/lessons');
  redirect('/coach/lessons?added=1');
}

/** Takes down one of the coach's own videos for their athletes. */
export async function removeOwnVideo(formData: FormData): Promise<void> {
  await requireRole('coach');
  const item = String(formData.get('item') ?? '');
  if (!uuid.test(item)) redirect('/coach/lessons');
  const { error } = await (await supabaseServer()).rpc('remove_video', { item });
  if (error) console.error('remove_video failed', error.code, error.message);
  revalidatePath('/coach/lessons');
  redirect(`/coach/lessons?${error ? 'failed' : 'removed'}=1`);
}
