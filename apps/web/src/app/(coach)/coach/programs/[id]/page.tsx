import { Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { DraftSession, Numbers, PrescriptionType } from '@/lib/program-draft';
import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { setProgramListed } from '../actions';
import { draftStamp } from '@/lib/program-stamp';
import { Builder, type LibraryItem } from './builder';

export const metadata: Metadata = { title: 'Program builder · FitSphere Coach' };

/** A drill a program may hold: published, or the coach's own video that is still there. */
const usable = (c: { status: string; athletes_only: boolean; video_id: string | null } | null) =>
  !!c && (c.status === 'published' || (c.athletes_only && !!c.video_id));

async function Load({ params, searchParams }: PageProps<'/coach/programs/[id]'>) {
  const viewer = await requireRole('coach');
  const { id } = await params;
  const { saved } = await searchParams;
  if (!isUuid(id)) notFound();
  const supabase = await supabaseServer();
  const [program, library] = await Promise.all([
    supabase
      .from('programs')
      .select(
        'id, title, summary, weeks, show_on_profile, program_versions(id, version, published_at, program_sessions(id, week, day, position, title, session_items(id, position, item_id, type, prescription, cue, content_items(title, status, athletes_only, video_id))))',
      )
      .eq('id', id)
      .eq('coach_id', viewer.userId)
      .maybeSingle(),
    supabase.from('content_items').select('id, title, athletes_only, video_id, disciplines!inner(name, category_id, categories!inner(name, sort))')
      // Published drills, and the coach's own videos for their athletes.
      .or(`status.eq.published,and(athletes_only.eq.true,author_id.eq.${viewer.userId})`)
      .order('title')
      .limit(500),
  ]);
  if (program.error) throw program.error;
  if (library.error) throw library.error;
  const p = program.data;
  if (!p) notFound();

  const draft = p.program_versions.find((v) => !v.published_at);
  const live = p.program_versions.filter((v) => v.published_at).sort((a, b) => b.version - a.version)[0];
  const sessions: DraftSession[] = [...(draft?.program_sessions ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      key: s.id,
      week: s.week,
      day: s.day,
      title: s.title,
      items: [...s.session_items]
        .sort((a, b) => a.position - b.position)
        .map((it) => ({
          key: it.id,
          item: it.item_id,
          // Unpublished since it was added: someone else's drill has no readable title, and the coach's own one is
          // readable but no longer published. Both block saving, so both are marked for the coach to remove.
          title: it.content_items?.title ?? 'A drill',
          unavailable: !usable(it.content_items),
          type: it.type as PrescriptionType,
          ...(it.prescription as Numbers),
          cue: it.cue,
        })),
    }));
  const stamp = draftStamp({ draftId: draft?.id, title: p.title, summary: p.summary, weeks: p.weeks, sessionIds: sessions.map((s) => s.key) });
  const items: LibraryItem[] = library.data
    .filter((c) => !c.athletes_only || c.video_id)
    .sort((a, b) => a.disciplines.categories.sort - b.disciplines.categories.sort || Number(b.athletes_only) - Number(a.athletes_only) || a.title.localeCompare(b.title))
    .map((c) => ({ id: c.id, title: c.title, categoryId: c.disciplines.category_id, categoryName: c.disciplines.categories.name, discipline: c.disciplines.name, mine: c.athletes_only }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Tag variant="outline">Draft · v{draft?.version ?? 1}</Tag>
        {live ? <Tag variant="success">Live · v{live.version}</Tag> : null}
        {live ? (
          // Programs are invite only; a coach lists one on their public profile only by choice.
          <form action={setProgramListed} className="flex items-center gap-3">
            <input type="hidden" name="program" value={p.id} />
            <input type="hidden" name="listed" value={p.show_on_profile ? 'false' : 'true'} />
            <span className="text-[14px] text-muted">{p.show_on_profile ? 'Shown on your public profile.' : 'Not on your public profile.'}</span>
            <button type="submit" className="text-[14px] font-medium underline underline-offset-4">
              {p.show_on_profile ? 'Hide from my profile' : 'Show on my profile'}
            </button>
          </form>
        ) : null}
      </div>
      {/* Only this tab's own save starts the builder again. Anything else that refreshes the page (the profile switch,
          another tab's save) keeps the unsaved edits; the builder keeps the stamp it loaded, so a stale save is refused. */}
      <Builder
        key={String(saved ?? 'loaded')}
        stamp={stamp}
        program={{ id: p.id, title: p.title, summary: p.summary, weeks: p.weeks }} sessions={sessions} library={items} saved={!!saved} />
    </>
  );
}

export default function BuilderPage(props: PageProps<'/coach/programs/[id]'>) {
  return (
    <main className="wrap flex flex-col gap-6 pb-20 pt-6 md:pt-8">
      <Link href="/coach/programs" className="self-start text-[14px] font-medium underline underline-offset-4">
        All programs
      </Link>
      <Suspense fallback={null}>
        <Load {...props} />
      </Suspense>
    </main>
  );
}
