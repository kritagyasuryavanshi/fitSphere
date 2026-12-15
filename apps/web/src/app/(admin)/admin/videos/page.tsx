import { Button } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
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
  const videos = await supabase.rpc('admin_videos');
  if (videos.error) throw videos.error;
  return (
    <>
      {removed ? (
        <p role="status" className="m-0 text-[15px] font-medium text-success">
          Video removed. It no longer shows on FitSphere.
        </p>
      ) : failed ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          That did not save. Try again.
        </p>
      ) : null}
      {videos.data.length ? (
        <ul aria-label="Coach videos" className="m-0 flex list-none flex-col gap-3 p-0">
          {videos.data.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line-strong p-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link href={`/videos/${v.id}`} className="text-[16px] font-medium underline underline-offset-4">
                  {v.title}
                </Link>
                <span className="text-[14px] text-muted">
                  {v.coach} · {day.format(new Date(v.created_at))}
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
      <p className="m-0 text-[16px] text-ink-soft">Videos coaches share with their own athletes, newest first. FitSphere does not review these.</p>
      <Suspense fallback={null}>
        <Videos {...props} />
      </Suspense>
    </main>
  );
}
