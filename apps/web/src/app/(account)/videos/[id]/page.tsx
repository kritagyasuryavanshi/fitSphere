import { Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Video } from '@/app/(public)/learn/[category]/[slug]/video';
import { ReportForm } from '@/components/report-form';
import { ReportNotice } from '@/components/report-notice';
import { UploadedVideo } from '@/components/uploaded-video';
import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { requireSignedIn } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Coach video · FitSphere', robots: { index: false } };

// A video a coach shares only with their athletes. RLS returns it to the coach, to athletes whose program uses it, and to admins.
async function CoachVideo({ params }: PageProps<'/videos/[id]'>) {
  const viewer = await requireSignedIn();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await supabaseServer();
  const [item, file, mine] = await Promise.all([
    supabase.from('content_items').select('title, author_id, video_id, upload_id, disciplines(name, categories(name))').eq('id', id).eq('athletes_only', true).maybeSingle(),
    supabase.rpc('video_file', { item: id }),
    supabase.rpc('in_my_program', { item: id }),
  ]);
  if (item.error) throw item.error;
  if (file.error) throw file.error;
  if (mine.error) throw mine.error;
  const v = item.data;
  if (!v) notFound();
  const own = v.author_id === viewer.userId;
  const admin = viewer.roles.includes('admin');
  // Someone who left the program still reads the name of what they trained, but no longer watches it.
  const open = own || admin || mine.data;

  return (
    <>
      {file.data ? (
        <UploadedVideo item={id} title={v.title} />
      ) : open && v.video_id && !v.upload_id ? (
        <Video id={v.video_id} title={v.title} start={null} end={null} positions={[]} />
      ) : (
        <p className="m-0 flex aspect-video w-full items-center justify-center rounded-card bg-mist p-6 text-center text-[16px] text-muted">This video is not available any more.</p>
      )}
      <h1 className="m-0 break-words font-display text-[40px] font-normal uppercase leading-[0.95] md:text-[56px]">{v.title}</h1>
      <p className="m-0 text-[15px] text-muted">
        {v.disciplines.categories.name} · {v.disciplines.name}
      </p>
      <div>
        <Tag variant="outline">{own ? 'Only your athletes see this' : 'From your coach, not reviewed by FitSphere'}</Tag>
      </div>
      <Suspense fallback={null}>
        <ReportNotice />
      </Suspense>
      {own || admin ? null : (
        <>
          <p className="m-0 text-[15px]">Stop if a movement hurts, and ask your coach.</p>
          <ReportForm kind="video" target={id} back={`/videos/${id}`} label="this video" />
        </>
      )}
    </>
  );
}

export default function CoachVideoPage(props: PageProps<'/videos/[id]'>) {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-4 px-4 pb-20 pt-8 md:px-10">
      <Suspense fallback={null}>
        <CoachVideo {...props} />
      </Suspense>
    </main>
  );
}
