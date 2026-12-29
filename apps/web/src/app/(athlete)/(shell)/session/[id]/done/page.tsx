import { indiaToday, isHardSet, nextSessionDate } from '@fitsphere/core';
import { buttonClass, Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { isUuid } from '@/lib/programs';
import { isIsoDate } from '@/lib/session-player';
import { records, sportGroup } from '@/lib/progress';
import { minutesBetween, summarise, type SummaryItem } from '@/lib/session-summary';
import { StoryCard } from '@/components/story-card';
import { sessionStory } from '@/lib/story-card';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { NoteForm } from './note-form';

export const metadata: Metadata = { title: 'Session done · FitSphere' };

const kgFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const nextDay = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 bg-mist p-4 md:p-5 rounded-card">
      <dt className="text-[14px] text-muted">{label}</dt>
      <dd className="m-0 font-display text-[36px] leading-none md:text-[44px]">{value}</dd>
    </div>
  );
}

async function Done({ params, searchParams }: PageProps<'/session/[id]/done'>) {
  const viewer = await requireRole('athlete');
  const { id } = await params;
  const { date: dateParam } = await searchParams;
  const date = typeof dateParam === 'string' ? dateParam : indiaToday();
  if (!isUuid(id) || !isIsoDate(date)) notFound();

  const supabase = await supabaseServer();
  const { data: log, error } = await supabase
    .from('session_logs')
    .select(
      'id, program_id, title, category_id, categories(name), started_at, completed_at, note, item_logs(position, type, rounds_done, rounds_planned, technique, effort, set_logs(set_no, reps, load_kg, rpe))',
    )
    .eq('athlete_id', viewer.userId)
    .eq('session_id', id)
    .eq('on_date', date)
    .maybeSingle();
  if (error) throw error;
  if (!log) notFound();
  if (!log.completed_at) redirect(`/session/${id}?date=${date}`);

  // The plan, for skipped drills and planned rounds. Published sessions stay readable after the athlete leaves.
  const gym = log.category_id === 'gym';
  const [items, session, programs, starter, muscles] = await Promise.all([
    supabase
      .from('session_items')
      .select('position, type, item_id, prescription, content_items(title)')
      .eq('session_id', id)
      .order('position'),
    supabase
      .from('program_sessions')
      .select('week, version_id, program_versions(title)')
      .eq('id', id)
      .maybeSingle(),
    supabase.rpc('my_programs'),
    // A FitSphere starter plan has no coach, so nobody else sees the log.
    log.program_id
      ? supabase.rpc('program_is_starter', { program: log.program_id })
      : Promise.resolve({ data: false, error: null }),
    // Hard sets per primary muscle in this workout (rules in docs/plans/m3-metrics.md).
    gym
      ? supabase.rpc('hard_sets_per_muscle', {
          athlete: viewer.userId,
          from_date: date,
          to_date: date,
          log: log.id,
        })
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [items, session, programs, starter, muscles]) if (r.error) throw r.error;
  // New-user path M6: what this session taught (each lesson's first key cue) and when the next session is.
  const enrolled = programs.data!.find((p) => p.program_id === log.program_id);
  const [cues, planSessions] = await Promise.all([
    supabase
      .from('content_notes')
      .select('item_id, body')
      .eq('kind', 'cue')
      .eq('position', 1)
      .in(
        'item_id',
        items.data!.map((i) => i.item_id),
      ),
    session.data
      ? supabase
          .from('program_sessions')
          .select('week, day, position')
          .eq('version_id', session.data.version_id)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (cues.error) throw cues.error;
  if (planSessions.error) throw planSessions.error;
  const firstCue = new Map(cues.data.map((c) => [c.item_id, c.body]));
  const learned = [
    ...new Map(
      items.data!.flatMap((i) =>
        firstCue.has(i.item_id) && i.content_items
          ? [[i.item_id, { title: i.content_items.title, cue: firstCue.get(i.item_id)! }]]
          : [],
      ),
    ).values(),
  ];
  const nextDate = enrolled
    ? nextSessionDate(
        [
          {
            id: enrolled.enrollment_id,
            startDate: enrolled.start_date,
            weeks: enrolled.weeks,
            sessions: planSessions.data,
          },
        ],
        date,
      )
    : null;
  const hardSets = log.item_logs.flatMap((l) => l.set_logs).filter(isHardSet).length;
  const mostSets = Math.max(1, ...muscles.data!.map((m) => m.sets));
  const coach = programs.data!.find((p) => p.program_id === log.program_id)?.coach_name || 'your coach';

  const logs = new Map(log.item_logs.map((l) => [l.position, l]));
  const summaryItems: SummaryItem[] = items.data!.map((it) => {
    const l = logs.get(it.position);
    const p = it.prescription as { rounds?: number };
    return {
      position: it.position,
      title: it.content_items?.title ?? 'No longer in the library',
      type: it.type,
      // The log keeps the rounds planned when it was saved; a skipped drill falls back to the plan.
      plannedRounds:
        it.type === 'rounds'
          ? (l?.rounds_planned ?? (Number.isInteger(Number(p.rounds)) ? Number(p.rounds) : null))
          : null,
      log: l
        ? {
            roundsDone: l.rounds_done,
            technique: l.technique,
            effort: l.effort,
            sets: [...l.set_logs]
              .sort((a, b) => a.set_no - b.set_no)
              .map((s) => ({ reps: s.reps, loadKg: s.load_kg === null ? null : Number(s.load_kg) })),
          }
        : null,
    };
  });
  const s = summarise(summaryItems);
  // New best (rules in docs/plans/m3-metrics.md): this date's best set beats every earlier date's, from all your logs.
  const exerciseIds = [
    ...new Set(
      items
        .data!.filter((it) => it.type === 'sets' && logs.get(it.position)?.set_logs.length)
        .map((it) => it.item_id)
        .filter((x): x is string => !!x),
    ),
  ];
  const history = exerciseIds.length
    ? await supabase
        .from('session_logs')
        .select('on_date, item_logs!inner(item_id, set_logs(reps, load_kg))')
        .eq('athlete_id', viewer.userId)
        .lte('on_date', date)
        // The same sports as the progress page, so both screens agree on a best.
        .in('category_id', [...sportGroup(log.category_id)])
        .in('item_logs.item_id', exerciseIds)
    : { data: [], error: null };
  if (history.error) throw history.error;
  const newBest = new Set(
    records(history.data!, date)
      .filter((r) => r.isNew)
      .map((r) => r.itemId),
  );
  const itemIds = new Map(items.data!.map((it) => [it.position, it.item_id]));
  const minutes = minutesBetween(log.started_at, log.completed_at);
  const drills = summaryItems.filter((i) => i.type !== 'sets');
  const exercises = summaryItems.filter((i) => i.type === 'sets');
  const programTitle = session.data?.program_versions?.title;
  const where = [
    log.title,
    programTitle && session.data ? `${programTitle}, week ${session.data.week}` : programTitle,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="m-0 text-[15px] text-muted">{where}</p>
        <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">
          {log.category_id === 'gym' ? 'Workout done.' : 'Session done.'}
        </h1>
      </div>

      <dl
        aria-label="Summary"
        className="m-0 grid grid-cols-2 gap-2 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]"
      >
        {minutes !== null ? <Stat label="Time" value={minutes < 1 ? '<1 min' : `${minutes} min`} /> : null}
        <Stat
          label={exercises.length && !drills.length ? 'Exercises logged' : 'Logged'}
          value={`${s.itemsLogged} / ${s.items}`}
        />
        {s.roundsPlanned ? <Stat label="Rounds" value={`${s.roundsDone} / ${s.roundsPlanned}`} /> : null}
        {s.technique !== null ? <Stat label="Technique feel" value={String(s.technique)} /> : null}
        {exercises.length ? <Stat label="Sets" value={String(s.sets)} /> : null}
        {exercises.length && s.volumeKg ? (
          <Stat label="Volume" value={`${kgFormat.format(s.volumeKg)} kg`} />
        ) : null}
        {/* Hard sets are a gym metric; S&C and boxing sets never count (docs/plans/m3-metrics.md). */}
        {gym && exercises.length ? <Stat label="Hard sets" value={String(hardSets)} /> : null}
      </dl>

      <div className="flex flex-wrap items-start gap-8">
        <section aria-labelledby="your-log" className="flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          <h2 id="your-log" className="m-0 text-[20px] font-semibold">
            Your log
          </h2>
          {drills.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line text-[13px] text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Drill
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Rounds
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Feel
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      RPE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {drills.map((d) => (
                    <tr key={d.position} className="border-b border-line">
                      <th scope="row" className="py-2.5 pr-3 font-normal">
                        {d.title}
                      </th>
                      <td className="py-2.5 pr-3">
                        {d.type === 'rounds'
                          ? `${d.log?.roundsDone ?? 0} / ${d.plannedRounds ?? '–'}`
                          : d.log
                            ? 'Done'
                            : '–'}
                      </td>
                      <td className="py-2.5 pr-3">{d.log ? (d.log.technique ?? '–') : 'Skipped'}</td>
                      <td className="py-2.5">{d.log?.effort ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {exercises.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line text-[13px] text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Exercise
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Sets
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((e) => (
                    <tr key={e.position} className="border-b border-line">
                      <th scope="row" className="py-2.5 pr-3 font-normal">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {e.title}
                          {newBest.has(itemIds.get(e.position) ?? '') ? (
                            <Tag variant="success">New best</Tag>
                          ) : null}
                        </span>
                      </th>
                      <td className="py-2.5">
                        {e.log?.sets.length
                          ? e.log.sets
                              .map((x) =>
                                x.loadKg === null ? `${x.reps} reps` : `${x.reps} × ${x.loadKg} kg`,
                              )
                              .join(', ')
                          : 'Skipped'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {gym && muscles.data!.length ? (
            <section aria-labelledby="by-muscle" className="flex flex-col gap-3 pt-2">
              <h2 id="by-muscle" className="m-0 text-[20px] font-semibold">
                Hard sets by muscle
              </h2>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {muscles.data!.map((m) => (
                  <li key={m.muscle_id} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[15px]">
                      <span>{m.name}</span>
                      <span className="text-muted">
                        {m.sets} {m.sets === 1 ? 'set' : 'sets'}
                      </span>
                    </div>
                    <div aria-hidden="true" className="h-2 bg-mist rounded-full overflow-hidden">
                      <div className="h-full bg-ink" style={{ width: `${(m.sets / mostSets) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="m-0 text-[13px] text-muted">
                A hard set is at least one rep at effort 7 or more, counted for the exercise&rsquo;s main
                muscle.
              </p>
            </section>
          ) : null}
          <p className="m-0 text-[14px] text-muted">
            Self-reported.{' '}
            {starter.data ? 'Only you see' : coach === 'your coach' ? 'Your coach sees' : `${coach} sees`}{' '}
            this log and your note.
          </p>
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5 border border-line p-5 rounded-card">
          {learned.length ? (
            <section aria-labelledby="learned" className="flex flex-col gap-2">
              <h2 id="learned" className="m-0 text-[20px] font-semibold">
                What you learned
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {learned.map((l) => (
                  <li key={l.title} className="text-[15px]">
                    <span className="font-semibold">{l.title}:</span> {l.cue}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {nextDate ? (
            <p className="m-0 border-t border-line pt-4 text-[16px] font-medium">
              Next session: {nextDay.format(new Date(`${nextDate}T00:00:00Z`))}
            </p>
          ) : null}
          <NoteForm session={id} date={date} coach={starter.data ? null : coach} initial={log.note} />
          <div className="flex flex-wrap gap-3 border-t border-line pt-5">
            <Link href="/today" className={buttonClass()}>
              Back to Today
            </Link>
            <Link
              href={`/session/${id}?date=${date}`}
              className="flex min-h-12 items-center text-[15px] font-medium underline underline-offset-4"
            >
              Edit your log
            </Link>
          </div>
        </aside>
      </div>
      <StoryCard story={sessionStory({ sport: log.categories?.name ?? 'Training', minutes, rounds: s.roundsDone, sets: s.sets })} />
    </>
  );
}

// T-SessionDone and G-WorkoutDone: every number comes from the saved logs through summarise().
export default function DonePage(props: PageProps<'/session/[id]/done'>) {
  return (
    <main className="wrap flex flex-col gap-6 pb-24 pt-6 md:pt-8">
      <Suspense fallback={null}>
        <Done {...props} />
      </Suspense>
    </main>
  );
}
