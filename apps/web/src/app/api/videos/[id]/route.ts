import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { uploadsOn, watchLink } from '@/lib/video-storage';

// The address a player uses for an uploaded video. The database decides whether the caller may watch it now
// (video_file), then the browser goes on to a short-lived link to the file.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const none = new Response('Not found', { status: 404, headers: { 'cache-control': 'private, no-store' } });
  if (!isUuid(id) || !uploadsOn()) return none;
  const { data, error } = await (await supabaseServer()).rpc('video_file', { item: id });
  if (error) console.error('video_file failed', error.code, error.message);
  if (!data) return none;
  return new Response(null, { status: 302, headers: { location: await watchLink(data), 'cache-control': 'private, no-store' } });
}
