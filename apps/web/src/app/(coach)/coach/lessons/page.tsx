import { Button, buttonClass, Tag, type TagVariant } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { removeOwnVideo } from './actions';

export const metadata: Metadata = { title: 'My lessons · FitSphere Coach' };

const statuses: Record<string, { label: string; tab: string; variant: TagVariant; action: string }> = {
  draft: { label: 'Draft', tab: 'Drafts', variant: 'outline', action: 'Edit' },
  in_review: { label: 'In review', tab: 'In review', variant: 'warning', action: 'See what you sent' },
  needs_changes: { label: 'Needs changes', tab: 'Needs changes', variant: 'danger', action: 'Fix and resubmit' },
  published: { label: 'Live', tab: 'Live', variant: 'success', action: 'See it live' },
};
const kinds: Record<string, string> = { skill: 'Skill lesson', drill: 'Drill', exercise: 'Exercise', guide: 'Guide' };
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

async function Lessons({ searchParams }: PageProps<'/coach/lessons'>) {
  const viewer = await requireRole('coach');
  const { status, submitted, added, removed, failed } = await searchParams;
  const supabase = await supabaseServer();
  const { data: all, error } = await supabase
    .from('content_items')
    .select('id, slug, title, kind, status, review_note, video_broken, updated_at, athletes_only, video_id, disciplines(name, category_id, categories(name))')
    .eq('author_id', viewer.userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  const data = all.filter((i) => !i.athletes_only);
  // A removed video that a program still names stays as a row without a video; it is not listed.
  const videos = all.filter((i) => i.athletes_only && i.video_id);
  const filter = typeof status === 'string' && status in statuses ? status : null;
  const shown = filter ? data.filter((i) => i.status === filter) : data;
  const href = (i: (typeof data)[number]) => (i.status === 'published' ? `/learn/${i.disciplines.category_id}/${i.slug}` : `/coach/lessons/${i.id}`);
  const tabs: [string, string][] = [['all', 'All'], ...Object.entries(statuses).map(([k, v]): [string, string] => [k, v.tab])];

  return (
    <>
      {submitted ? (
        <p role="status" className="m-0 bg-success-soft p-4 text-[15px] font-medium text-success">
          Submitted. A reviewer checks it next.
        </p>
      ) : null}
      {added || removed ? (
        <p role="status" className="m-0 rounded-card bg-success-soft p-4 text-[15px] font-medium text-success">
          {added ? 'Saved. Open a program and add it from the drill library.' : 'Video removed. It no longer shows on FitSphere.'}
        </p>
      ) : failed ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          That did not save. Try again.
        </p>
      ) : null}
      <section aria-labelledby="mine" className="flex flex-col items-start gap-3 rounded-panel bg-mist p-5 md:p-6">
        <h2 id="mine" className="m-0 text-[20px] font-medium">
          For my athletes
        </h2>
        <p className="m-0 text-[15px] text-ink-soft">A YouTube link and a title. No review: use it in your programs at once. On FitSphere, only your athletes see it.</p>
        {videos.length ? (
          <ul aria-label="Videos for my athletes" className="m-0 flex w-full list-none flex-col p-0">
            {videos.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-line py-2">
                <div className="flex min-w-0 flex-col">
                  <Link href={`/videos/${v.id}`} className="inline-flex min-h-11 items-center text-[16px] font-medium underline underline-offset-4">
                    {v.title}
                  </Link>
                  <span className="text-[14px] text-muted">
                    {v.disciplines.categories.name} · {v.disciplines.name}
                  </span>
                  {v.video_broken ? <span className="text-[14px] font-medium text-danger">Video broken: YouTube says it is removed or private.</span> : null}
                </div>
                <details className="text-[14px]">
                  <summary className="flex min-h-11 cursor-pointer items-center text-muted underline underline-offset-4">
                    Remove<span className="sr-only"> {v.title}</span>
                  </summary>
                  <form action={removeOwnVideo} className="flex flex-col items-start gap-2 pb-2">
                    <input type="hidden" name="item" value={v.id} />
                    <p className="m-0">Programs keep the name, without the video. It stays on your YouTube.</p>
                    <Button type="submit" size="small" variant="danger">
                      Remove this video
                    </Button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        ) : null}
        <Link href="/coach/lessons/video" className={buttonClass()}>
          Add a video
        </Link>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[20px] font-medium">For everyone</h2>
          <p className="m-0 text-[15px] text-muted">Full lessons in the public library. A second coach reviews each one first. You cannot approve your own.</p>
        </div>
        <Link href="/coach/lessons/new" className={buttonClass({ variant: 'light' })}>
          New lesson
        </Link>
      </div>
      {/* Status tabs only once there are lessons to sort: on an empty page they are five zeros. */}
      {data.length ? <nav aria-label="Lesson status" className="flex flex-wrap gap-2">
        {tabs.map(([k, name]) => {
          const count = k === 'all' ? data.length : data.filter((i) => i.status === k).length;
          const current = k === 'all' ? !filter : filter === k;
          return (
            <Link
              key={k}
              href={k === 'all' ? '/coach/lessons' : `/coach/lessons?status=${k}`}
              aria-current={current ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-5 text-[15px] font-medium ${current ? 'bg-ink text-paper' : 'border border-line-strong'}`}
            >
              {name} {count}
            </Link>
          );
        })}
      </nav> : null}
      {!data.length ? (
        <div className="flex flex-col items-start gap-3 bg-mist p-8 rounded-card">
          <p className="m-0 text-[18px] font-medium">No lessons yet</p>
          <p className="m-0 text-[16px] text-muted">Your lessons and their review status appear here.</p>
        </div>
      ) : (
        // Stacked cards on a phone, a table-like row on desktop (M-K-Lessons, decision D3).
        <ul aria-label="Lessons" className="m-0 flex list-none flex-col p-0 md:border-t md:border-line">
          {shown.map((i) => {
            const s = statuses[i.status];
            return (
              <li
                key={i.id}
                className="mb-3 flex flex-col gap-2 border border-line p-4 md:mb-0 md:grid md:grid-cols-[minmax(0,3fr)_1fr_1fr_1fr_auto] md:items-center md:gap-4 md:border-0 md:border-b md:px-0 md:py-4 rounded-card"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[16px] font-medium">{i.title}</span>
                  {i.status === 'needs_changes' && i.review_note ? <span className="text-[14px] text-danger">{i.review_note}</span> : null}
                  {i.video_broken ? <span className="text-[14px] font-medium text-danger">Video broken: YouTube says it is removed or private.{s.action === 'Edit' || i.status === 'needs_changes' ? ' Re-link it.' : ''}</span> : null}
                </div>
                <span className="text-[14px] text-muted">{kinds[i.kind]}</span>
                <span>
                  <Tag variant={s.variant}>{s.label}</Tag>
                </span>
                <span className="text-[14px] text-muted">{day.format(new Date(i.updated_at))}</span>
                <Link href={href(i)} className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
                  {s.action}
                  <span className="sr-only">: {i.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function LessonsPage(props: PageProps<'/coach/lessons'>) {
  return (
    <main className="wrap flex flex-col gap-6 pb-20 pt-6 md:pt-8">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">My lessons</h1>
      <Suspense fallback={null}>
        <Lessons {...props} />
      </Suspense>
    </main>
  );
}
