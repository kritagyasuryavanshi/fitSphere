import {
  addDays,
  calendarWeek,
  indiaToday,
  programDay,
  sessionsOn,
  versionOn,
  weekProgress,
} from '@fitsphere/core';
import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { itemNoun } from '@/lib/content';
import { describePrescription, type Numbers, type PrescriptionType } from '@/lib/program-draft';
import { playable } from '@/lib/session-player';
import { nextSessions, pastSessions } from '@/lib/session-preview';
import { recommendStarter } from '@/lib/starter';
import { StartForm } from '@/app/(public)/start/start-form';
import { firstSport } from '@/lib/sports';
import { supabaseServer } from '@/lib/supabase/server';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';
import { requireRole } from '@/lib/viewer';
import { StoryCard } from '@/components/story-card';
import { comeback } from '@/lib/comeback';
import { weekStory } from '@/lib/story-card';
import { SendWaitingSets } from '../../(player)/session/[id]/waiting-sets';
import { WorkoutNow } from '../train/browser-workouts';
import { InviteLinkForm } from './invite-link-form';
import { NutritionToday } from './nutrition-today';

export const metadata: Metadata = { title: 'Today · FitSphere' };

const longDate = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const shortDate = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
// Short names for the week strip on phones; a new category falls back to its first three letters.
const shortNames: Record<string, string> = { boxing: 'Box', sc: 'S&C', gym: 'Gym' };
// Dates are India calendar dates as ISO strings; formatting them at UTC midnight keeps the day unchanged.
const dateOf = (iso: string) => new Date(`${iso}T00:00:00Z`);

function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(
      now,
    ),
  );
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Header({ today, line }: { today: string; line: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 animate-enter text-[15px] text-faint">
        {longDate.format(dateOf(today))} · {line}
      </p>
      <div className="flex flex-wrap items-end gap-x-6">
        <h1 className="m-0 animate-enter font-display text-[40px] font-normal uppercase leading-[0.92] [--d:60ms] md:text-[80px]">Today</h1>
        <Link href="/form-check" className="-my-1 flex min-h-11 items-center text-[15px] text-line-strong underline underline-offset-4 hover:text-paper">
          Check my form
        </Link>
      </div>
    </div>
  );
}

// The player runs rounds and timed drills; a session with sets waits for the set logger.
function SessionAction({
  id,
  name,
  date,
  canPlay,
  log,
}: {
  id: string;
  name: string;
  date: string;
  canPlay: boolean;
  log?: { completed_at: string | null };
}) {
  if (log?.completed_at) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-volt px-3 py-1.5 text-[14px] font-semibold text-ink">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M2.5 7.5l3 3 6-7" />
          </svg>
          Done
        </span>
        <Link
          href={`/session/${id}/done?date=${date}`}
          className="draw text-[15px] font-medium"
        >
          Review your log<span className="sr-only"> for {name}</span>
        </Link>
      </div>
    );
  }
  if (!canPlay) return null;
  return (
    <Link
      href={`/session/${id}`}
      aria-label={`${log ? 'Continue session' : 'Start session'}: ${name}`}
      className={`${buttonClass({ variant: 'volt' })} min-h-14 w-full text-[17px] md:w-auto md:self-start`}
    >
      {log ? 'Continue session' : 'Start session'}
    </Link>
  );
}

/** What the phone tab bar has no room for. */
const more = (
  <nav aria-label="More for you" className="flex flex-wrap gap-x-6 gap-y-1">
    {(
      [
        ['/form-check', 'Form check'],
        ['/exercises', 'Exercises'],
        ['/coaching', 'Your coaching'],
        ['/account/programs', 'My programs'],
      ] as const
    ).map(([href, label]) => (
      <Link key={href} href={href} className="flex min-h-11 items-center gap-1.5 text-[15px] font-medium">
        <span className="draw">{label}</span> <span aria-hidden="true">→</span>
      </Link>
    ))}
  </nav>
);

type Preview = { key: string; name: string; line: string; href: string | null; drills: string[] };

/** Sessions on other days: look at what is in them, and log a past one that was not finished. */
function Previews({ id, title, sessions }: { id: string; title: string; sessions: Preview[] }) {
  if (!sessions.length) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="m-0 text-[20px] font-semibold">
        {title}
      </h2>
      <ul className="m-0 flex list-none flex-col border-t border-line p-0">
        {sessions.map((s) => (
          <li key={s.key} className="flex flex-wrap items-start justify-between gap-x-4 border-b border-line py-1">
            <details className="min-w-0 flex-1">
              <summary className="min-h-11 cursor-pointer py-2.5 text-[16px] font-medium">
                {s.name} <span className="text-[14px] font-normal text-muted">{s.line}</span>
              </summary>
              <ol className="m-0 flex list-none flex-col gap-1.5 p-0 pb-3 text-[15px] text-ink-soft">
                {s.drills.length ? s.drills.map((d, i) => <li key={i}>{d}</li>) : <li>No drills listed</li>}
              </ol>
            </details>
            {s.href ? (
              <Link href={s.href} className="flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
                Log it<span className="sr-only"> now: {s.name}, {s.line}</span>
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Today() {
  const viewer = await requireRole('athlete');
  const supabase = await supabaseServer();
  const today = indiaToday();
  const days = calendarWeek(today);
  const workoutNow = <WorkoutNow key={viewer.userId} userId={viewer.userId} from={days[0]!.date} to={days[6]!.date} />;
  const [{ data: programs, error }, latestFeedback, basics, weekLogs] = await Promise.all([
    supabase.rpc('my_programs'),
    // The newest coach feedback from the last 14 days, also after leaving every program; older ones live on Coach feedback.
    supabase
      .from('feedback')
      .select('id, body, coach_name, created_at')
      .eq('athlete_id', viewer.userId)
      // From midnight India time 13 days ago, not UTC midnight.
      .gte('created_at', `${addDays(today, -13)}T00:00:00+05:30`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('athlete_basics').select('days_per_week, equipment, injury_notes').eq('user_id', viewer.userId).maybeSingle(),
    // The weekly goal ring (new-user path M6): days with a finished session this calendar week.
    supabase
      .from('session_logs')
      .select('on_date, category_id')
      .eq('athlete_id', viewer.userId)
      .not('completed_at', 'is', null)
      .gte('on_date', days[0]!.date)
      .lte('on_date', days[6]!.date),
  ]);
  if (error) throw error;
  if (latestFeedback.error) throw latestFeedback.error;
  if (basics.error) throw basics.error;
  if (weekLogs.error) throw weekLogs.error;
  const chosenDays = basics.data?.days_per_week;
  const trainedDates = weekLogs.data.map((l) => l.on_date);
  const feedbackCard = latestFeedback.data ? (
    <section
      aria-labelledby="coach-feedback"
      className="flex flex-col gap-2 rounded-panel border-l-4 border-volt bg-mist p-6"
    >
      <h2 id="coach-feedback" className="m-0 text-[15px] font-semibold">
        Feedback from {latestFeedback.data.coach_name || 'your coach'}
      </h2>
      <p className="m-0 line-clamp-3 whitespace-pre-line text-[16px]">{latestFeedback.data.body}</p>
      <Link
        href="/account/feedback"
        className="draw self-start text-[15px] font-medium"
      >
        Read and reply
      </Link>
    </section>
  ) : null;

  if (!programs.length) {
    // Point at the athlete's own sport, never boxing by default; with no live sport chosen, the whole library.
    const [prefs, live, starters] = await Promise.all([
      supabase.from('athlete_prefs').select('category_id, answers').eq('user_id', viewer.userId),
      supabase.from('categories').select('id, name').eq('is_live', true).order('sort'),
      supabase.rpc('starter_plans'),
    ]);
    const goal = weekProgress(trainedDates, today, undefined, chosenDays);
    if (prefs.error) throw prefs.error;
    if (live.error) throw live.error;
    if (starters.error) throw starters.error;
    const suggested = recommendStarter(prefs.data, live.data, starters.data, {
      days: basics.data?.days_per_week,
      equipment: basics.data?.equipment,
      limits: !!basics.data?.injury_notes,
    });
    const plan = suggested.plan;
    const sport = live.data.find(
      (c) =>
        c.id ===
        firstSport(
          prefs.data.map((p) => p.category_id),
          live.data,
        ),
    );
    return (
      <>
        <SendWaitingSets athlete={viewer.userId} />
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-panel bg-ink p-5 text-paper md:p-8">
          <Header today={today} line={`Welcome, ${viewer.name}`} />
          {/* Only plan sessions count, so a ring at zero would say nothing before the first plan. */}
          {goal.done ? (
            <WeekRing done={goal.done} goal={goal.goal} />
          ) : chosenDays ? (
            <p className="m-0 text-[15px] text-line-strong">
              Your goal: {chosenDays} {chosenDays === 1 ? 'day' : 'days'} a week
            </p>
          ) : null}
        </div>
        {feedbackCard}
        {plan ? (
          <section
            aria-labelledby="plan"
            className="flex flex-col items-start gap-3 rounded-panel border-2 border-volt bg-ink p-5 text-paper md:gap-4 md:p-8"
          >
            <p className="m-0 text-[14px] uppercase tracking-wide text-volt">{suggested.fit === 'match' ? 'Free plan for you' : 'Closest free plan'}</p>
            <h2 id="plan" className="m-0 font-display text-[40px] font-normal uppercase leading-none">
              {plan.title}
            </h2>
            {basics.data?.injury_notes ? (
              <p className="m-0 max-w-[56ch] text-[15px]">Not adjusted for the injury or limit you told us about. Read the notes below first.</p>
            ) : null}
            <div className="flex flex-wrap items-center gap-4">
              <StartForm program={plan.program_id} slug={plan.slug} label="Start your first session" />
              <Link href={`/start/${plan.slug}`} className="text-[15px] text-paper underline">
                See all {plan.weeks} weeks
              </Link>
            </div>
            <p className="m-0 max-w-[56ch] text-[16px] text-mist">{plan.summary}</p>
            {suggested.notes.length ? (
              <ul className="m-0 flex max-w-[56ch] list-none flex-col gap-1.5 p-0 text-[15px] text-paper">
                {suggested.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : null}
            {suggested.coachFirst ? (
              <p className="m-0 max-w-[56ch] text-[16px] text-paper">
                This is a beginner plan, and you already train, so it may be too easy. You cannot hire a coach during the beta, but you can{' '}
                <Link href="/coaches" className="font-semibold text-volt underline underline-offset-4">
                  see which coaches are live
                </Link>
                .
              </p>
            ) : null}
          </section>
        ) : (
          <section aria-labelledby="plan" className="flex flex-col items-start gap-4 rounded-panel bg-ink p-6 text-paper md:p-8">
            <h2 id="plan" className="m-0 font-display text-[40px] font-normal uppercase leading-none">
              No free plan fits yet
            </h2>
            {suggested.notes.map((n) => (
              <p key={n} className="m-0 max-w-[56ch] text-[16px] text-mist">
                {n}
              </p>
            ))}
            <p className="m-0 max-w-[56ch] text-[16px] text-mist">You can still do single lessons in the time and place you have.</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href={sport ? `/learn/${sport.id}` : '/learn'} className={buttonClass({ variant: 'volt' })}>
                Pick a lesson
              </Link>
              <Link href="/welcome/2" className="text-[15px] text-paper underline">
                Change my answers
              </Link>
              <Link href="/start" className="text-[15px] text-paper underline">
                See all free plans
              </Link>
            </div>
          </section>
        )}
        {workoutNow}
        <NutritionToday />
        <section aria-labelledby="none" className="flex flex-col items-start gap-4 rounded-panel bg-mist p-6 md:p-8">
          <h2 id="none" className="m-0 font-display text-[32px] font-normal uppercase leading-none">
            No program yet
          </h2>
          <p className="m-0 max-w-[56ch] text-[16px] text-ink-soft">
            Join your coach&rsquo;s program with their invite link. Or start with the lessons in the library.
          </p>
          <InviteLinkForm />
          <div className="flex flex-wrap gap-3">
            <Link
              href={sport ? `/learn/${sport.id}` : '/learn'}
              className={buttonClass({ variant: 'light' })}
            >
              {sport ? `Browse ${sport.name} ${itemNoun(sport.id, 2)}` : 'Browse the library'}
            </Link>
            <Link href="/search" className={buttonClass({ variant: 'light' })}>
              Search lessons
            </Link>
          </div>
        </section>
        {more}
      </>
    );
  }

  // The schedule first: every published version of the athlete's programs and their sessions, without drills.
  const [versionRows, categoryRows] = await Promise.all([
    supabase
      .from('program_versions')
      .select('id, program_id, version, effective_from, title, weeks')
      .in(
        'program_id',
        programs.map((p) => p.program_id),
      )
      .not('published_at', 'is', null),
    supabase.from('categories').select('id, name'),
  ]);
  if (versionRows.error) throw versionRows.error;
  if (categoryRows.error) throw categoryRows.error;
  const sessionRows = await supabase
    .from('program_sessions')
    .select('id, version_id, week, day, position, title')
    .in(
      'version_id',
      versionRows.data.map((v) => v.id),
    );
  if (sessionRows.error) throw sessionRows.error;

  const categories = new Map(categoryRows.data.map((c) => [c.id, c.name]));
  const byEnrollment = new Map(programs.map((p) => [p.enrollment_id, p]));
  const versions = versionRows.data.map((v) => ({ ...v, effectiveFrom: v.effective_from! }));
  // Each date follows the version in effect that day, so tomorrow's cell shows a version that starts tomorrow.
  const due = (date: string) =>
    sessionsOn(
      programs.flatMap((p) => {
        const v = versionOn(
          versions.filter((x) => x.program_id === p.program_id),
          date,
        );
        return v
          ? [
              {
                id: p.enrollment_id,
                startDate: p.start_date,
                weeks: v.weeks!,
                sessions: sessionRows.data.filter((s) => s.version_id === v.id),
              },
            ]
          : [];
      }),
      date,
    );
  const todays = due(today);
  const week = days.map((d) => ({ ...d, sessions: due(d.date) }));
  const next = todays.length
    ? null
    : Array.from({ length: 28 }, (_, i) => addDays(today, i + 1))
        .map((date) => ({ date, sessions: due(date) }))
        .find((d) => d.sessions.length);

  const past = pastSessions(due, today);
  const upcoming = nextSessions(due, today);
  // A past session is finished on the date it was scheduled for.
  const pastLogs = past.length
    ? await supabase
        .from('session_logs')
        .select('session_id, on_date')
        .eq('athlete_id', viewer.userId)
        .not('completed_at', 'is', null)
        .gte('on_date', addDays(today, -7))
        .lt('on_date', today)
    : { data: [], error: null };
  if (pastLogs.error) throw pastLogs.error;
  const missed = past.filter((s) => !pastLogs.data.some((l) => l.session_id === s.id && l.on_date === s.date));
  const shown = [...todays, ...missed, ...upcoming];

  // Drills only for the sessions on this page. A drill shows as a link only while it is published.
  const itemRows = shown.length
    ? await supabase
        .from('session_items')
        .select(
          'session_id, position, item_id, type, prescription, cue, content_items(title, slug, status, athletes_only, disciplines(category_id))',
        )
        .in(
          'session_id',
          shown.map((s) => s.id),
        )
    : { data: [], error: null };
  if (itemRows.error) throw itemRows.error;
  const preview = (s: (typeof missed)[number], canLog: boolean): Preview => {
    const items = itemRows.data.filter((i) => i.session_id === s.id).sort((a, b) => a.position - b.position);
    return {
      key: `${s.programId}-${s.id}-${s.date}`,
      name: s.title.trim() || `Week ${s.week}, day ${s.day}`,
      line: `${shortDate.format(dateOf(s.date))} · ${byEnrollment.get(s.programId)!.title}`,
      href: canLog && playable(items) ? `/session/${s.id}?date=${s.date}` : null,
      drills: items.map((i) => `${i.content_items?.title ?? 'No longer in the library'} · ${describePrescription(i.type as PrescriptionType, i.prescription as Numbers)}`),
    };
  };
  // Today's logs decide Start, Continue or Done on each card.
  const logRows = todays.length
    ? await supabase
        .from('session_logs')
        .select('session_id, completed_at')
        .eq('athlete_id', viewer.userId)
        .eq('on_date', today)
        .in(
          'session_id',
          todays.map((s) => s.id),
        )
    : { data: [], error: null };
  if (logRows.error) throw logRows.error;
  const goal = weekProgress(trainedDates, today, week.filter((d) => d.sessions.length).length, chosenDays);
  const trainedSports = [...new Set(weekLogs.data.map((l) => l.category_id))].map((id) => categories.get(id) ?? id);

  // Sessions still to do come first; finished ones drop below. Sort is stable, so the plan's order holds otherwise.
  const isDone = (id: string) => !!logRows.data.find((l) => l.session_id === id)?.completed_at;
  const ordered = [...todays].sort((a, b) => Number(isDone(a.id)) - Number(isDone(b.id)));

  const missedPreviews = missed.map((s) => preview(s, true));
  const openToday = todays.some((s) => !isDone(s.id));
  // After today's sessions are done, a missed one is not offered on top of them.
  const back =
    todays.length && !openToday
      ? null
      : comeback({
          missed: missedPreviews.map((p) => ({ ...p, playable: !!p.href })),
          openToday,
          trainedLately: pastLogs.data.length > 0 || logRows.data.some((l) => l.completed_at),
        });

  return (
    <>
      <SendWaitingSets athlete={viewer.userId} />
      <div className="flex flex-col gap-4 rounded-panel bg-ink p-5 text-paper md:gap-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <Header today={today} line={`${greeting()}, ${viewer.name}`} />
          <WeekRing done={goal.done} goal={goal.goal} />
        </div>
        <p className={`m-0 text-[16px] font-medium text-faint ${todays.length ? 'max-md:sr-only' : ''}`}>
          {todays.length
            ? `${todays.length} ${todays.length === 1 ? 'session' : 'sessions'} today`
            : 'Rest day'}
        </p>
      </div>

      {back ? (
        <section aria-labelledby="comeback" className="flex flex-col items-start gap-3 rounded-panel border border-line-strong p-6">
          <h2 id="comeback" className="m-0 text-[20px] font-semibold">
            {back.pick ? 'Pick up where you left off' : "Start with today's session"}
          </h2>
          <p className="m-0 max-w-[60ch] text-[16px] text-ink-soft">
            {missed.length === 1 ? 'One session was not finished' : `${missed.length} sessions were not finished`} in the last 7 days. You do not need to make up{' '}
            {missed.length === 1 ? 'for it' : 'for them all'}.{' '}
            {back.pick ? 'If you feel rested, do this one today, or skip it and carry on with your next session.' : 'Do what is planned for today and carry on from there.'}
          </p>
          {back.ease ? (
            <p className="m-0 max-w-[60ch] text-[15px]">
              After a quiet week, fewer rounds or lighter weights are fine. If you stopped because of pain or illness, ask a doctor or physio first.
            </p>
          ) : null}
          {back.pick ? (
            <>
              <Link href={back.pick.href!} className={buttonClass({ variant: 'ink' })}>
                Do it now: {back.pick.name}
              </Link>
              <p className="m-0 text-[14px] text-muted">{back.pick.line}. It is logged on the day it was planned.</p>
            </>
          ) : null}
        </section>
      ) : null}

      {todays.length ? (
        <ul aria-label="Today's sessions" className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {ordered.map((s) => {
            const p = byEnrollment.get(s.programId)!;
            const at = programDay(p.start_date, p.weeks, today)!;
            const items = itemRows.data
              .filter((i) => i.session_id === s.id)
              .sort((a, b) => a.position - b.position);
            const name = s.title.trim() || `Week ${at.week}, day ${at.day}`;
            return (
              <li key={`${s.programId}-${s.id}`}>
                <article aria-label={name} className="flex h-full flex-col gap-2 rounded-panel border border-line bg-paper p-5 md:gap-4 md:p-6 transition-[border-color] duration-200 hover:border-line-strong">
                  <p className="m-0 text-[14px] text-muted">
                    {categories.get(p.category_id)} · {p.title}, week {at.week} ·{' '}
                    {p.coach_name || 'FitSphere plan'}
                  </p>
                  <h2 className="m-0 font-display text-[36px] font-normal uppercase leading-none">{name}</h2>
                  <SessionAction
                    id={s.id}
                    name={name}
                    date={today}
                    canPlay={playable(items)}
                    log={logRows.data.find((l) => l.session_id === s.id)}
                  />
                  <p className="m-0 text-[14px] text-muted">
                    {items.length
                      ? `${items.length} ${items.length === 1 ? 'drill' : 'drills'}`
                      : 'No drills listed'}
                  </p>
                  {items.length ? (
                    <details>
                      <summary className="min-h-11 cursor-pointer py-2.5 text-[15px] font-medium">
                        See what is in it
                      </summary>
                      <ol className="m-0 flex list-none flex-col border-t border-line p-0">
                        {items.map((it) => {
                          const content = it.content_items;
                          return (
                            <li key={it.position} className="flex flex-col gap-0.5 border-b border-line py-2.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                                {content?.disciplines && (content.status === 'published' || content.athletes_only) ? (
                                  <Link
                                    href={content.athletes_only ? `/videos/${it.item_id}` : `/learn/${content.disciplines.category_id}/${content.slug}`}
                                    className="text-[16px] font-medium underline-offset-4 hover:underline"
                                  >
                                    {content.title}
                                  </Link>
                                ) : (
                                  <span className="text-[16px] font-medium">No longer in the library</span>
                                )}
                                <span className="text-[14px] text-muted">
                                  {describePrescription(it.type as PrescriptionType, it.prescription as Numbers)}
                                </span>
                              </div>
                              {it.cue ? <span className="text-[14px] text-ink-soft">{it.cue}</span> : null}
                            </li>
                          );
                        })}
                      </ol>
                    </details>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      ) : (
        <section aria-label="Rest day" className="flex flex-col gap-2 rounded-panel bg-mist p-6 md:p-8">
          <p className="m-0 text-[18px] font-medium">No session today. Rest and recover.</p>
          {next ? (
            <p className="m-0 text-[15px] text-ink-soft">
              Next: {shortDate.format(dateOf(next.date))} ·{' '}
              {next.sessions
                .map((s) => s.title.trim() || byEnrollment.get(s.programId)!.title)
                .join(', ')}{' '}
            </p>
          ) : (
            <p className="m-0 text-[15px] text-ink-soft">
              No more sessions are planned in your programs for the next four weeks.
            </p>
          )}
          <p className="m-0 mt-2 text-[15px] text-ink-soft">Want to move anyway? It is optional.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/train" className={buttonClass({ variant: 'ink' })}>
              Start a workout
            </Link>
            <Link href="/exercises" className={buttonClass({ variant: 'light' })}>
              Browse exercises
            </Link>
          </div>
        </section>
      )}

      {/* Below the session, so Start is on a phone's first screen. */}
      <div className="rounded-panel bg-ink p-3 text-paper md:p-6">
        <ol aria-label="This week" className="m-0 grid list-none grid-cols-7 gap-1.5 p-0 md:gap-2">
          {week.map((d) => {
            const isToday = d.date === today;
            const ids = [...new Set(d.sessions.map((s) => byEnrollment.get(s.programId)!.category_id))];
            // Phones have about 35 px per day, so they get short labels; wider screens get the full names.
            const full = ids.length ? ids.map((id) => categories.get(id) ?? id).join(' + ') : 'Rest';
            // Deduplicated: two new sports can share a three-letter fallback.
            const short = ids.length
              ? [...new Set(ids.map((id) => shortNames[id] ?? (categories.get(id) ?? id).slice(0, 3)))]
              : ['Rest'];
            return (
              <li
                key={d.date}
                aria-current={isToday ? 'date' : undefined}
                className={`flex min-h-14 flex-col justify-between gap-1 rounded-xl p-1.5 text-[12px] md:min-h-20 md:p-3 md:text-[13px] ${isToday ? 'bg-volt text-ink' : d.sessions.length ? 'bg-ink-soft text-paper' : 'border border-ink-soft text-faint'}`}
              >
                <span className="font-semibold">
                  {d.name}
                  {isToday ? <span className="sr-only"> (Today)</span> : null}
                </span>
                <span className="leading-tight">
                  {/* One sport per line, so two sports on one day still fit. */}
                  <span className="flex flex-col md:hidden">
                    {short.map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </span>
                  <span className="hidden md:inline">{full}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <Previews id="missed" title="Not finished in the last 7 days" sessions={missedPreviews} />
      <Previews id="upcoming" title="Coming up" sessions={upcoming.map((s) => preview(s, false))} />
      {workoutNow}
      <NutritionToday />

      {feedbackCard}
      {goal.done ? <StoryCard story={weekStory({ done: goal.done, goal: goal.goal, sports: trainedSports })} /> : null}
      {more}
    </>
  );
}

// Lessons the athlete added from the AI guide today (M5-04). RLS shows each athlete only their own.
async function AddedToday() {
  const viewer = await requireRole('athlete');
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('today_extras')
    .select('item_id, content_items(slug, title, disciplines(category_id))')
    .eq('athlete_id', viewer.userId)
    .eq('on_date', indiaToday())
    .order('created_at');
  if (error) throw error;
  const items = data.flatMap((d) => (d.content_items ? [d.content_items] : []));
  if (!items.length) return null;
  return (
    <section aria-labelledby="added" className="flex flex-col gap-2">
      <h2 id="added" className="m-0 text-[20px] font-semibold">
        Added from Ask AI
      </h2>
      <ul className="m-0 flex list-none flex-col border-t border-line p-0">
        {items.map((c) => (
          <li key={c.slug} className="border-b border-line">
            <Link
              href={`/learn/${c.disciplines.category_id}/${c.slug}`}
              className="flex min-h-12 items-center text-[16px] font-medium"
            >
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// C-Today and G-Today (one screen for every sport), T-TodayEmpty when there is no program.
export default function TodayPage() {
  return (
    <main className="wrap flex flex-col gap-6 pb-24 pt-6 md:pt-8">
      <Suspense fallback={null}>
        <Today />
      </Suspense>
      <Suspense fallback={null}>
        {ASK_AI_VISIBLE ? <AddedToday /> : null}
      </Suspense>
    </main>
  );
}

/** Training days with a finished session this week against the goal. Rest days never break it: it counts the week, not a streak. */
function WeekRing({ done, goal }: { done: number; goal: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  const filled = Math.min(done, goal) / goal;
  return (
    <p className="m-0 flex animate-enter items-center gap-3 text-[15px] font-medium [--d:120ms]">
      <svg aria-hidden="true" viewBox="0 0 40 40" className="size-10 -rotate-90 md:size-14">
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-ink-soft" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - filled)}
          strokeLinecap="round"
          className="stroke-volt transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span>
        {done} of {goal} training {goal === 1 ? 'day' : 'days'} this week{done >= goal ? ' · goal met' : ''}
      </span>
    </p>
  );
}
