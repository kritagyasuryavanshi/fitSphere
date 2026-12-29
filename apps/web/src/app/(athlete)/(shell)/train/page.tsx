import type { Metadata } from 'next';
import { Suspense } from 'react';
import { db } from '@/lib/db';
import type { Numbers, PrescriptionType } from '@/lib/program-draft';
import { isPlace, planFacts, sessionFit, trainingDefaults } from '@/lib/starter';
import { supabaseServer } from '@/lib/supabase/server';
import type { EntryPlan, Swap } from '@/lib/train';
import { requireRole } from '@/lib/viewer';
import { Train, TrainTop, type ReadySession } from './train';

export const metadata: Metadata = { title: 'Workout now · FitSphere' };

const TIMES = [15, 30, 45, 60];

async function WorkoutNow({ searchParams }: PageProps<'/train'>) {
  const viewer = await requireRole('athlete');
  const params = await searchParams;
  const supabase = await supabaseServer();
  // The ready plans are public, so they are read as a guest, as on the home page.
  const [prefs, basics, plans] = await Promise.all([
    supabase.from('athlete_prefs').select('category_id, answers').eq('user_id', viewer.userId),
    supabase.from('athlete_basics').select('equipment, injury_notes').eq('user_id', viewer.userId).maybeSingle(),
    db().rpc('starter_plans'),
  ]);
  if (prefs.error) throw prefs.error;
  if (basics.error) throw basics.error;
  if (plans.error) throw plans.error;

  const usual = trainingDefaults(prefs.data, basics.data?.equipment);
  const minutes = TIMES.find((t) => String(t) === params.minutes) ?? usual.minutes;
  const place = isPlace(params.place) ? params.place : usual.place;
  const focus = ['boxing', 'sc', 'gym'].find((f) => f === params.focus) ?? 'any';

  // Week 1 only: later weeks assume the ones before them.
  const versions = plans.data.map((p) => p.version_id);
  const rows = versions.length
    ? await db()
        .from('program_sessions')
        .select('id, version_id, day, position, title, session_items(position, type, prescription, cue, item_id, content_items(title, slug, status, is_sample, disciplines(category_id)))')
        .in('version_id', versions)
        .eq('week', 1)
        .order('day')
        .order('position')
    : { data: [], error: null };
  if (rows.error) throw rows.error;

  const sessions: ReadySession[] = plans.data.flatMap((plan) => {
    const fit = focus === 'any' || focus === plan.category_id ? sessionFit(plan.slug, minutes, place) : null;
    if (!fit) return [];
    return rows.data
      .filter((s) => s.version_id === plan.version_id)
      .flatMap((s) => {
        const items = [...s.session_items].sort((a, b) => a.position - b.position);
        const entries: EntryPlan[] = items.flatMap((it) => {
          const c = it.content_items;
          return c?.disciplines && c.status === 'published' && !c.is_sample
            ? [{ title: c.title, kind: it.type as PrescriptionType, plan: it.prescription as Numbers, cue: it.cue, itemId: it.item_id, href: `/learn/${c.disciplines.category_id}/${c.slug}` }]
            : [];
        });
        // A session with a missing drill is not the one we reviewed.
        if (!entries.length || entries.length !== items.length) return [];
        return [{ id: s.id, title: s.title.trim() || `Day ${s.day}`, plan: plan.title, facts: planFacts(plan.slug)!, long: fit === 'long', entries }];
      });
  });

  // For every ready session, not only the ones shown, so a workout picked up later still gets its swaps, fresh from the library.
  const itemIds = [...new Set(rows.data.flatMap((s) => s.session_items.filter((i) => i.type === 'sets').map((i) => i.item_id)))];
  const links = itemIds.length
    ? await db()
        .from('content_links')
        .select('from_id, sort, to:content_items!content_links_to_id_fkey(id, title, slug, kind, status, is_sample, disciplines(category_id))')
        .in('from_id', itemIds)
        .eq('kind', 'alternative')
        .order('sort')
    : { data: [], error: null };
  if (links.error) throw links.error;
  const swaps: Record<string, Swap[]> = {};
  for (const { from_id, to } of links.data) {
    if (to?.kind !== 'exercise' || to.status !== 'published' || to.is_sample || !to.disciplines) continue;
    (swaps[from_id] ??= []).push({ itemId: to.id, title: to.title, href: `/learn/${to.disciplines.category_id}/${to.slug}` });
  }

  return (
    <Train
      // Another account in this browser starts with nothing on screen from the last one.
      key={viewer.userId}
      userId={viewer.userId}
      choice={{ minutes, place, focus }}
      sessions={sessions}
      swaps={swaps}
      limits={!!basics.data?.injury_notes}
    />
  );
}

/** Train outside a plan: one reviewed session that fits the time and equipment, boxing rounds, or the athlete's own workout. */
export default function TrainPage(props: PageProps<'/train'>) {
  return (
    <main className="wrap flex flex-col gap-4 pb-24 pt-4 md:gap-6 md:pt-8">
      <Suspense fallback={<TrainTop />}>
        <WorkoutNow {...props} />
      </Suspense>
    </main>
  );
}
