import { allRows } from '@/lib/all-rows';
import { addDays, adherence, calendarWeek, indiaToday, sessionsOn, versionOn } from '@fitsphere/core';
import { buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { Stat } from '@/components/stat';
import { planStage } from '@/lib/coach-board';
import { coachFlags, type CoachFlag } from '@/lib/coach-flags';
import type { supabaseServer } from '@/lib/supabase/server';
import { InviteLinks } from './invite-links';

// C-CoachDash and M-C-CoachDash. Only the coach's own active athletes: RLS returns active enrollments in the coach's
// programs, and logs only through coach_reads_program. Adherence is SQL adherence(); flags follow lib/coach-flags.ts.
const LOOKBACK_DAYS = 56;
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmt = (iso: string) => shortDate.format(new Date(`${iso}T00:00:00Z`));
const longDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

type Db = Awaited<ReturnType<typeof supabaseServer>>;

function flagText(f: CoachFlag, lastLog: string | undefined) {
  if (f.type === 'pain') return ['Reported pain', 'Reported pain in the last 7 days.'];
  if (f.type === 'missed') return ['Missed sessions', `${f.count} sessions missed in a row. ${lastLog ? `Last finished ${fmt(lastLog)}.` : 'None finished in the last 8 weeks.'}`];
  return ['High effort', 'Effort 9 or higher in the last two sessions (14 days).'];
}

export async function Dashboard({ supabase, name, programIds }: { supabase: Db; name: string; programIds: string[] }) {
  const today = indiaToday();
  const week = calendarWeek(today);
  const since = addDays(today, -LOOKBACK_DAYS);

  const [enrollments, versions, requests, logs] = await Promise.all([
    // RLS already limits a coach to active enrollments; the filter keeps it so whatever other read rule appears.
    supabase.from('enrollments').select('id, athlete_id, program_id, start_date').in('program_id', programIds).eq('status', 'active'),
    supabase.from('program_versions').select('id, program_id, version, effective_from, title, weeks').in('program_id', programIds).not('published_at', 'is', null),
    supabase.rpc('coach_requests'),
    // The coach's logs from the last 8 weeks, page by page past the API's 1,000-row cap.
    allRows((from, to) =>
      supabase
        .from('session_logs')
        .select('athlete_id, program_id, session_id, on_date, created_at, completed_at, note, item_logs(effort, set_logs(rpe))')
        .in('program_id', programIds)
        .gte('on_date', since)
        .order('on_date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to),
    ),
  ]);
  for (const r of [enrollments, versions, requests, logs]) if (r.error) throw r.error;
  const rows = enrollments.data!;
  const byProgram = (programId: string) => versions.data!.filter((v) => v.program_id === programId).map((v) => ({ ...v, effectiveFrom: v.effective_from! }));
  // Only the versions in effect somewhere in the window, so republished programs do not pile up rows.
  const used = new Set<string>();
  for (const e of rows) for (let d = e.start_date > since ? e.start_date : since; d <= week[6]!.date; d = addDays(d, 1)) {
    const v = versionOn(byProgram(e.program_id), d);
    if (v) used.add(v.id);
  }
  const athleteIds = [...new Set(rows.map((e) => e.athlete_id))];
  const [sessions, profiles, counts, pains] = await Promise.all([
    used.size
      ? allRows((from, to) => supabase.from('program_sessions').select('id, version_id, week, day, position').in('version_id', [...used]).order('id').range(from, to))
      : Promise.resolve({ data: [], error: null }),
    rows.length ? supabase.from('profiles').select('id, display_name').in('id', [...new Set(rows.map((e) => e.athlete_id))]) : Promise.resolve({ data: [], error: null }),
    // shortcut: one adherence() call per enrollment; move to a set-returning SQL function past ~50 athletes.
    Promise.all(rows.map((e) => supabase.rpc('adherence', { athlete: e.athlete_id, program: e.program_id }))),
    // Pain reports from the AI guide in the last week (RLS: only athletes this coach can read).
    athleteIds.length
      ? supabase.from('pain_reports').select('athlete_id, reported_on').in('athlete_id', athleteIds).gte('reported_on', addDays(today, -6))
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [sessions, profiles, pains, ...counts]) if (r.error) throw r.error;

  const names = new Map(profiles.data!.map((p) => [p.id, p.display_name || 'Athlete']));
  const board = rows
    .map((e, i) => {
      const own = byProgram(e.program_id);
      // From this enrollment only: an athlete who left and rejoined starts afresh.
      const mine = logs.data!.filter((l) => l.athlete_id === e.athlete_id && l.program_id === e.program_id && l.on_date >= e.start_date);
      const doneKey = new Set(mine.filter((l) => l.completed_at).map((l) => `${l.session_id}|${l.on_date}`));
      // Sessions this enrollment scheduled from the later of its start and the lookback, to the end of this week.
      const scheduled: { date: string; done: boolean }[] = [];
      for (let d = e.start_date > since ? e.start_date : since; d <= week[6]!.date; d = addDays(d, 1)) {
        const v = versionOn(own, d);
        if (!v) continue;
        const plan = { id: e.id, startDate: e.start_date, weeks: v.weeks!, sessions: sessions.data!.filter((s) => s.version_id === v.id) };
        for (const s of sessionsOn([plan], d)) scheduled.push({ date: d, done: doneKey.has(`${s.id}|${d}`) });
      }
      const finished = mine.filter((l) => l.completed_at).map((l) => ({ date: l.on_date, efforts: l.item_logs.flatMap((i) => [...(i.effort ? [i.effort] : []), ...i.set_logs.flatMap((x) => x.rpe ?? [])]) }));
      const lastLog = mine.find((l) => l.completed_at)?.on_date;
      const current = versionOn(own, today);
      const { stage, label } = planStage(e.start_date, current?.weeks, today);
      const c = counts[i]!.data![0];
      return {
        id: e.id,
        athleteId: e.athlete_id,
        name: names.get(e.athlete_id) ?? 'Athlete',
        program: current?.title ?? 'Program',
        stage,
        where: label,
        percent: adherence(c?.completed ?? 0, c?.scheduled ?? 0),
        sessions: `${c?.completed ?? 0} of ${c?.scheduled ?? 0} sessions`,
        thisWeek: scheduled.filter((s) => s.date >= week[0]!.date),
        note: mine.find((l) => l.note.trim())?.note.trim(),
        lastLog,
        lastActivity: mine[0]?.on_date,
        // Joined inside the lookback window: no log yet is new, not 8 weeks idle.
        joinedRecently: e.start_date > since,
        flags: coachFlags({ scheduled, finished, painDates: pains.data!.filter((p) => p.athlete_id === e.athlete_id).map((p) => p.reported_on), today, ended: stage === 'finished' }),
      };
    })
    .sort((a, b) => b.flags.length - a.flags.length || a.name.localeCompare(b.name));

  const active = board.filter((b) => b.stage === 'active');
  const finished = board.filter((b) => b.stage === 'finished');
  // Someone in two programs is one athlete.
  const athletes = new Set(active.map((b) => b.athleteId)).size;
  const loggedThisWeek = logs.data!.filter((l) => l.completed_at && l.on_date >= week[0]!.date).length;
  const percents = active.map((b) => b.percent).filter((p): p is number => p !== null);
  const average = percents.length ? Math.floor(percents.reduce((a, b) => a + b, 0) / percents.length) : null;
  // Pain is about the athlete, not a program: once per athlete, even if they are in two of this coach's programs.
  const painShown = new Set<string>();
  const attention = board.flatMap((b) =>
    b.flags.filter((f) => f.type !== 'pain' || (!painShown.has(b.athleteId) && !!painShown.add(b.athleteId))).map((f) => ({ ...b, flag: f })),
  );

  // One published program: the button opens its invite straight away. More than one: a link to each.
  const published = [...new Set(versions.data!.map((v) => v.program_id))].map((id) => ({ id, title: versionOn(byProgram(id), today)?.title || 'Program' }));
  const waiting = requests.data!.filter((r) => r.status === 'requested').length;

  return (
    <main className="wrap flex flex-col gap-8 pb-24 pt-6 md:pt-8">
      <div className="flex flex-col gap-6 rounded-panel bg-ink p-5 text-paper md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="m-0 animate-enter text-[15px] text-faint">
            Hello, {name} · {longDate.format(new Date(`${today}T00:00:00Z`))}
          </p>
          <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] [--d:60ms] md:text-[80px]">Athletes</h1>
        </div>
        <div className="flex animate-enter flex-wrap gap-3 [--d:120ms]">
          {published.length > 1 ? null : (
            <Link href={published[0] ? `/coach/programs/${published[0].id}/invite` : '/coach/programs'} className={buttonClass({ variant: 'ghost' })}>
              {published[0] ? 'Invite athletes' : 'Publish a program to invite'}
            </Link>
          )}
          <Link href="/coach/programs/new" className={buttonClass({ variant: 'volt' })}>
            New program
          </Link>
        </div>
      </div>

      {/* Phone: two across, the third full width, so no stat sits alone in half a row. */}
      <dl aria-label="This week" className="m-0 grid grid-cols-2 gap-2 md:grid-cols-3 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <Stat label="Active athletes" value={String(athletes)} />
        <Stat label="Sessions logged this week" value={String(loggedThisWeek)} />
        <Stat label="Average adherence" value={average === null ? '–' : `${average}%`} hint="Active athletes, each from their start date to today" />
      </dl>
      </div>

      {published.length > 1 ? (
        <section aria-labelledby="invite" className="flex flex-col gap-3">
          <h2 id="invite" className="m-0 text-[20px] font-semibold">
            Invite athletes
          </h2>
          <InviteLinks programs={published} />
        </section>
      ) : null}

      {waiting ? (
        <Link href="/coach/clients" className="flex min-h-14 items-center justify-between gap-4 rounded-card border border-line-strong p-4 text-[16px] font-medium hover:border-ink hover:text-ink">
          {waiting} coaching {waiting === 1 ? 'request' : 'requests'} to answer
          <span aria-hidden="true">→</span>
        </Link>
      ) : null}

      <section aria-labelledby="attention" className="flex flex-col gap-3">
        <h2 id="attention" className="m-0 text-[20px] font-semibold">
          Needs your attention
        </h2>
        {attention.length ? (
          <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
            {attention.map((a) => {
              const [label, text] = flagText(a.flag, a.lastLog);
              return (
                <li key={`${a.id}-${a.flag.type}`} className="flex flex-col gap-1 rounded-panel border-l-4 border-danger bg-mist p-5">
                  <span className="text-[13px] font-semibold uppercase tracking-wide text-danger">{label}</span>
                  <Link href={`/coach/athletes/${a.id}`} className="self-start text-[17px] font-medium underline underline-offset-4 hover:decoration-2">
                    {a.name}
                  </Link>
                  <span className="text-[14px] text-muted">{a.program}</span>
                  <span className="text-[15px] text-ink-soft">{text}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-[15px] text-muted">Nothing needs your attention. Flags show missed sessions and very high effort.</p>
        )}
      </section>

      <section aria-labelledby="board" className="flex flex-col gap-3">
        <h2 id="board" className="m-0 text-[20px] font-semibold">
          Active this week
        </h2>
        {active.length ? (
          <>
          {/* Column names for wide screens; each cell also names itself for screen readers and phones. */}
          <div aria-hidden="true" className="hidden border-b border-line pb-2 text-[13px] text-muted md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,2fr)] md:gap-x-4">
            <span>Athlete</span>
            <span>Program</span>
            <span>Mon–Sun</span>
            <span>Adherence</span>
            <span>Latest note</span>
          </div>
          <ul aria-label="Athletes this week" className="m-0 flex list-none flex-col gap-3 p-0 md:gap-0">
            {active.map((b) => (
              // Phones: a stacked card per athlete (decision D3). Wider screens: one row per athlete.
              <li
                key={b.id}
                className="grid grid-cols-2 gap-x-4 gap-y-2 border border-line p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,2fr)] md:items-center transition-colors duration-150 md:rounded-none md:border-0 md:border-b md:px-2 md:py-3.5 md:hover:bg-mist rounded-card"
              >
                <Link href={`/coach/athletes/${b.id}`} className="col-span-2 text-[16px] font-medium underline-offset-4 hover:underline md:col-span-1">
                  {b.name}
                  <span className="sr-only">: open logs and give feedback</span>
                </Link>
                <span className="flex flex-col text-[15px]">
                  <span className="text-[13px] text-muted md:sr-only">Program</span>
                  {b.program} · {b.where}
                </span>
                <span className="flex flex-col text-[15px]">
                  <span className="text-[13px] text-muted md:sr-only">Mon–Sun</span>
                  {b.thisWeek.length ? `${b.thisWeek.filter((s) => s.done).length} of ${b.thisWeek.length} done` : 'None scheduled'}
                </span>
                <span className="flex flex-col text-[15px]">
                  <span className="text-[13px] text-muted md:sr-only">Adherence</span>
                  <span className="flex items-center gap-2">
                    {b.percent === null ? '–' : `${b.percent}%`}
                    {b.percent === null ? null : (
                      <span aria-hidden="true" className="h-1.5 w-12 overflow-hidden rounded-full bg-line">
                        <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, b.percent)}%` }} />
                      </span>
                    )}
                  </span>
                </span>
                <span className="col-span-2 flex flex-col text-[15px] text-ink-soft md:col-span-1">
                  <span className="text-[13px] text-muted md:sr-only">Latest note</span>
                  {b.note ?? (b.lastActivity ? `No note · last log ${fmt(b.lastActivity)}` : b.joinedRecently ? 'No sessions logged yet' : 'No log in the last 8 weeks')}
                </span>
              </li>
            ))}
          </ul>
          </>
        ) : (
          <p className="m-0 rounded-panel bg-mist p-6 text-[16px] text-ink-soft">
            {finished.length ? 'Nobody is in a running program now.' : 'No athletes yet.'} Share a program&rsquo;s invite link, and athletes who join show up here with their training each week.
          </p>
        )}
        <p className="m-0 max-w-[80ch] text-[13px] text-muted">
          Adherence is finished sessions out of planned ones, from the athlete&rsquo;s start date to today, not only this week. A session planned for today counts as planned until it is done. Logs and notes are self-reported.
        </p>
      </section>

      {finished.length ? (
        <section aria-labelledby="finished" className="flex flex-col gap-3">
          <h2 id="finished" className="m-0 text-[20px] font-semibold">
            Finished programs
          </h2>
          <p className="m-0 max-w-[70ch] text-[15px] text-ink-soft">These athletes are past the last week. You still see their logs until they leave or you remove them. Invite them to another program to keep going.</p>
          <ul aria-label="Finished programs" className="m-0 flex list-none flex-col border-t border-line p-0">
            {finished.map((b) => (
              <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-3 text-[15px]">
                <Link href={`/coach/athletes/${b.id}`} className="text-[16px] font-medium underline-offset-4 hover:underline">
                  {b.name}
                  <span className="sr-only">: open logs and give feedback</span>
                </Link>
                <span className="text-ink-soft">
                  {b.program} · {b.percent === null ? 'no sessions planned' : `${b.percent}% of the whole program, ${b.sessions}`}
                  {b.lastLog ? ` · last finished ${fmt(b.lastLog)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
