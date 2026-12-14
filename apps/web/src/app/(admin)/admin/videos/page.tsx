import { Button } from '@fitsphere/ui';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { removeCoachVideo } from './actions';

export const metadata: Metadata = { title: 'Coach videos · FitSphere Admin' };

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

async function Videos({ searchParams }: PageProps<'/admin/videos'>) {
  await requireRole('admin');
  const { removed, error: failed } = await searchParams;
  const supabase = await supabaseServer();
  const [videos, used] = await Promise.all([supabase.rpc('admin_videos'), supabase.rpc('admin_video_bytes')]);
  if (videos.error) throw videos.error;
  if (used.error) throw used.error;
  return (
    <>
      {removed ? (
        <p role="status" className="m-0 text-[15px] font-medium text-success">
          Video removed. Nobody can open it now.
        </p>
      ) : failed ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          That did not save. Try again.
        </p>
      ) : null}
      <p className="m-0 text-[16px] font-medium">{(used.data / 1e9).toFixed(2)} GB of 9 GB used. New uploads stop at 9 GB, before the free storage ends.</p>
      {videos.data.length ? (
        <ul aria-label="Coach videos" className="m-0 flex list-none flex-col gap-3 p-0">
          {videos.data.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line-strong p-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                {/* A plain link: a public lesson's address goes on to the file itself. */}
                <a href={v.athletes_only ? `/videos/${v.id}` : `/api/videos/${v.id}`} className="text-[16px] font-medium underline underline-offset-4">
                  {v.title}
                </a>
                <span className="text-[14px] text-muted">
                  {v.coach} · {day.format(new Date(v.created_at))} · {v.athletes_only ? 'Own athletes only, not reviewed' : 'Lesson for everyone'} · {v.uploaded ? `${(v.bytes / 1e6).toFixed(1)} MB` : 'YouTube'}
                </span>
              </div>
              <details className="text-[15px]">
                <summary className="flex min-h-11 cursor-pointer items-center underline underline-offset-4">
                  Remove<span className="sr-only"> {v.title}</span>
                </summary>
                <form action={removeCoachVideo} className="flex flex-col items-start gap-2 pt-1">
                  <input type="hidden" name="item" value={v.id} />
                  <p className="m-0 text-[14px] text-muted">This cannot be undone.</p>
                  <Button type="submit" size="small" variant="danger">
                    Remove this video
                  </Button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 rounded-panel bg-mist p-6 text-[16px] text-ink-soft">No coach videos yet.</p>
      )}
    </>
  );
}

export default function AdminVideosPage(props: PageProps<'/admin/videos'>) {
  return (
    <main className="wrap flex flex-col gap-6 pb-24 pt-6 md:pt-8 [&>*]:max-w-[1080px]">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Coach videos</h1>
      <p className="m-0 text-[16px] text-ink-soft">Every video a coach uploaded or shares with their own athletes, newest first.</p>
      <Suspense fallback={null}>
        <Videos {...props} />
      </Suspense>
    </main>
  );
}
