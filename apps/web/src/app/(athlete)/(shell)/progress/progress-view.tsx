import { allRows } from '@/lib/all-rows';
import { addDays, adherence, calendarWeek, indiaToday } from '@fitsphere/core';
import { buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BestLifts } from '@/components/best-lifts';
import { muscleTrend, records, SPORT_GROUPS as SPORTS } from '@/lib/progress';
import { activeSports, openingView } from '@/lib/sports';
import { supabaseServer } from '@/lib/supabase/server';
import { HomeTip } from '@/components/home-tip';
import { homeTipDue, weekRecap } from '@/lib/week-recap';
import { BrowserWorkouts } from '../train/browser-workouts';
import { WeightForm } from './weight-form';

// C-Progress and G-Progress. Every number comes from the M3-10 rules (docs/plans/m3-metrics.md): SQL adherence,
// hard_sets_per_muscle and skill_ratings, and bestOf / isNewRecord through lib/progress.ts.
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const indiaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
const indiaShort = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const kg = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const when = (date: string, today: string) => (date === today ? 'Today' : shortDate.format(new Date(`${date}T00:00:00Z`)));
const bestText = (r: { type: 'load' | 'reps'; value: number; reps: number }) => (r.type === 'load' ? `${kg.format(r.value)} kg × ${r.reps}` : `${r.value} reps`);

function Stat({ label, value, line, meter }: { label: string; value: string; line?: string; meter?: number | null }) {
  return (
    <div className="flex flex-col gap-1 p-4 md:p-8">
      <dt className="text-[14px] text-[#b5b5b7]">{label}</dt>
      <dd className="m-0 flex items-end justify-between gap-4">
        <span className="flex flex-col gap-1">
          <span className="font-display text-[36px] leading-none text-paper md:text-[56px]">{value}</span>
          {line ? <span className="text-[14px] text-[#d0d0d2]">{line}</span> : null}
        </span>
        {meter !== undefined && meter !== null ? (
          // A ring for a share; the number beside it is the accessible value.
          <span aria-hidden="true" className="relative size-12 flex-none rounded-full md:size-16" style={{ background: `conic-gradient(var(--color-volt) ${meter * 3.6}deg, var(--color-ink-soft) 0)` }}>
            <span className="absolute inset-[6px] rounded-full bg-ink md:inset-[7px]" />
          </span>
        ) : null}
      </dd>
    </div>
  );
}

/** A 1 to 5 rating as five segments, the filled ones volt. */
function Rating({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-2 w-6 rounded-pill ${value >= n - 0.25 ? 'bg-volt' : value >= n - 0.75 ? 'bg-[#e9f78a]' : 'bg-mist'}`} />
      ))}
    </span>
  );
}

const pill = (on: boolean) => `inline-flex min-h-11 items-center rounded-pill px-4 text-[14px] font-medium transition-colors duration-200 ${on ? 'bg-ink text-paper' : 'hover:bg-line'}`;

/**
 * The caller checks the athlete role and passes their id; route guards live in each page.tsx.
 * `only`: one sport of the training view, for an athlete who does both boxing and S&C.
 */
export async function ProgressView({ sport, userId, stay = false, only }: { sport: keyof typeof SPORTS; userId: string; stay?: boolean; only?: 'boxing' | 'sc' }) {
  const supabase = await supabaseServer();
  const today = indiaToday();
  const week = calendarWeek(today);
  const gym = sport === 'gym';

  // The Progress tab opens here, unless the athlete picked this view (stay). It follows the sport they train now.
  const opening = sport === 'training' && !stay;
  const [{ data: programs, error }, prefs, last] = await Promise.all([
    supabase.rpc('my_programs'),
    supabase.from('athlete_prefs').select('category_id').eq('user_id', userId),
    opening
      ? supabase.from('session_logs').select('category_id').eq('athlete_id', userId).not('completed_at', 'is', null).order('on_date', { ascending: false }).order('completed_at', { ascending: false }).limit(1)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (error) throw error;
  if (prefs.error) throw prefs.error;
  if (last.error) throw last.error;
  const joined = programs.map((p) => p.category_id);
  const chosen = prefs.data.map((p) => p.category_id);
  if (opening && openingView({ lastTrained: last.data[0]?.category_id ?? null, programs: joined, chosen }) === 'gym') redirect('/progress/gym');

  const active = activeSports(joined, chosen);
  const both = !gym && active.includes('boxing') && active.includes('sc');
  const shown: readonly string[] = only ? [only] : SPORTS[sport];
  const mine = programs.filter((p) => shown.includes(p.category_id));

  const [counts, history, ratings, muscles, musclesBefore, weights, recent] = await Promise.all([
    Promise.all(mine.map((p) => supabase.rpc('adherence', { athlete: userId, program: p.program_id }))),
    // Every log of the group, page by page past the API's 1,000-row cap.
    allRows((from, to) =>
      supabase
        .from('session_logs')
        .select('on_date, item_logs!inner(item_id, type, content_items(title), set_logs(reps, load_kg))')
        .eq('athlete_id', userId)
        .in('category_id', [...shown])
        .eq('item_logs.type', 'sets')
        .order('on_date')
        .order('id')
        .range(from, to),
    ),
    gym ? Promise.resolve({ data: [], error: null }) : supabase.rpc('skill_ratings', { athlete: userId }),
    gym ? supabase.rpc('hard_sets_per_muscle', { athlete: userId, from_date: week[0]!.date, to_date: week[6]!.date }) : Promise.resolve({ data: [], error: null }),
    gym
      ? supabase.rpc('hard_sets_per_muscle', { athlete: userId, from_date: addDays(week[0]!.date, -7), to_date: addDays(week[0]!.date, -1) })
      : Promise.resolve({ data: [], error: null }),
    gym
      ? supabase.from('body_metrics').select('weight_kg, measured_at').eq('user_id', userId).not('weight_kg', 'is', null).order('measured_at', { ascending: false }).limit(8)
      : Promise.resolve({ data: [], error: null }),
    // Every sport: the week is one week, whichever view is open.
    supabase.from('session_logs').select('on_date, category_id').eq('athlete_id', userId).not('completed_at', 'is', null).order('on_date', { ascending: false }).limit(60),
  ]);
  for (const r of [...counts, history, ratings, muscles, musclesBefore, weights, recent]) if (r.error) throw r.error;

  const scheduled = counts.reduce((n, r) => n + (r.data![0]?.scheduled ?? 0), 0);
  const completed = counts.reduce((n, r) => n + (r.data![0]?.completed ?? 0), 0);
  const percent = adherence(completed, scheduled);
  const titles = new Map(history.data!.flatMap((l) => l.item_logs.map((i) => [i.item_id, i.content_items?.title ?? ''] as const)));
  const recs = records(history.data!, today)
    .map((r) => ({ ...r, title: titles.get(r.itemId) || 'No longer in the library' }))
    .sort((a, b) => b.best.date.localeCompare(a.best.date) || a.title.localeCompare(b.title));

  // Skill ratings are for drills; their names come from the library.
  const ratingRows = ratings.data as { item_id: string; rating: number; logs: number }[];
  const drillTitles = ratingRows.length
    ? await supabase.from('content_items').select('id, title, disciplines(category_id)').in('id', ratingRows.map((r) => r.item_id))
    : { data: [], error: null };
  if (drillTitles.error) throw drillTitles.error;
  const skills = ratingRows
    // With one sport picked, its own drills only: a drill belongs to the sport it is listed under in the library.
    .map((r) => ({ ...r, title: drillTitles.data!.find((d) => d.id === r.item_id && (!only || d.disciplines?.category_id === only))?.title }))
    .filter((r): r is typeof r & { title: string } => !!r.title)
    .sort((a, b) => a.title.localeCompare(b.title));

  const hardSets = (muscles.data as { sets: number }[]).reduce((n, m) => n + m.sets, 0);
  type MuscleRow = { muscle_id: string; name: string; sets: number };
  const trend = muscleTrend(muscles.data as MuscleRow[], musclesBefore.data as MuscleRow[]);
  const mostSets = Math.max(1, ...trend.map((m) => m.sets));
  const bw = (weights.data as { weight_kg: number | null; measured_at: string }[]).map((w) => ({ kg: Number(w.weight_kg), at: w.measured_at }));
  const bwChange = bw.length > 1 ? Math.round((bw[0]!.kg - bw[bw.length - 1]!.kg) * 10) / 10 : null;
  const noun = gym ? 'Workouts' : 'Sessions';
  const days = (recent.data ?? []).map((r) => r.on_date);
  const recap = weekRecap(days, today);
  // Nothing to count yet: one next step says more than a page of zeros. A finished session of this sport counts, also with no sets written down.
  const fresh = !completed && !(recent.data ?? []).some((r) => shown.includes(r.category_id)) && !history.data!.length && !skills.length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Progress</h1>
        <nav aria-label="Training" className="flex animate-enter gap-1 rounded-pill bg-mist p-1 [--d:80ms]">
          {(
            [
              ['/progress?view=training', 'Boxing and S&C', !gym],
              ['/progress/gym', 'Gym', gym],
            ] as const
          ).map(([href, label, on]) => (
            <Link
              key={href}
              href={href}
              aria-current={on ? 'page' : undefined}
              className={pill(on)}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {both || only ? (
        <div className="-mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <nav aria-label="Sport" className="flex gap-1 rounded-pill bg-mist p-1">
            {(
              [
                ['/progress?view=training', 'Both', !only],
                ['/progress?view=training&sport=boxing', 'Boxing only', only === 'boxing'],
                ['/progress?view=training&sport=sc', 'S&C only', only === 'sc'],
              ] as const
            ).map(([href, label, on]) => (
              <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={pill(on)}>
                {label}
              </Link>
            ))}
          </nav>
          {only ? <p className="m-0 text-[14px] text-muted">Records here compare {only === 'boxing' ? 'boxing' : 'S&C'} sessions only.</p> : null}
        </div>
      ) : null}

      {recap ? (
        <section aria-labelledby="week" className="flex flex-wrap items-center justify-between gap-4 rounded-panel bg-mist p-5 md:p-6">
          <div className="flex flex-col gap-1">
            <h2 id="week" className="m-0 text-[20px] font-semibold">
              Your week
            </h2>
            <p className="m-0 text-[16px]">
              {recap.now} {recap.now === 1 ? 'session' : 'sessions'} finished so far. By this day last week: {recap.before}, and {recap.whole} in the whole week.
            </p>
          </div>
          <Link href="/today" className={buttonClass({ variant: 'ink' })}>
            See what is next
          </Link>
        </section>
      ) : null}

      {fresh ? (
        <section aria-labelledby="next" className="flex flex-col items-start gap-3 rounded-panel bg-mist p-5 md:p-6">
          <h2 id="next" className="m-0 text-[20px] font-semibold">
            Your next step
          </h2>
          <p className="m-0 max-w-[620px] text-[16px] text-ink-soft">
            {mine.length
              ? 'Finish your first session. Your records and numbers show here after that.'
              : `${gym ? 'No gym program yet.' : only ? `No ${only === 'boxing' ? 'boxing' : 'S&C'} program yet.` : 'No boxing or S&C program yet.'} Start a free plan or join your coach’s program, and your progress shows here as you log.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={mine.length ? '/today' : '/start'} className={buttonClass({ variant: 'volt' })}>
              {mine.length ? 'Open Today' : 'Start a free plan'}
            </Link>
            <Link href="/train" className={buttonClass({ variant: 'light' })}>
              Log my own workout
            </Link>
          </div>
        </section>
      ) : (
        <dl aria-label="Summary" className="m-0 grid animate-enter divide-y divide-ink-soft overflow-hidden rounded-panel bg-ink [--d:120ms] md:grid-cols-3 md:divide-x md:divide-y-0">
          <Stat label={`${noun} done`} value={String(completed)} line={`of ${scheduled} planned so far`} />
          <Stat label="On plan" value={percent === null ? '–' : `${percent}%`} line="Sessions done out of those planned, to today" meter={percent} />
          {gym ? (
            <Stat label="Hard sets this week" value={String(hardSets)} line={`${shortDate.format(new Date(`${week[0]!.date}T00:00:00Z`))} to ${shortDate.format(new Date(`${week[6]!.date}T00:00:00Z`))}`} />
          ) : (
            <Stat label="Skills rated" value={String(skills.length)} line="Drills with a technique feel" />
          )}
        </dl>
      )}

      <div className="flex flex-wrap items-start gap-8">
        {fresh ? null : gym ? (
          <section aria-labelledby="by-muscle" className="flex min-w-0 flex-[2_1_420px] flex-col gap-3">
            <h2 id="by-muscle" className="m-0 font-display text-[28px] font-normal uppercase leading-none">
              Hard sets per muscle, this week
            </h2>
            {trend.length ? (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {trend.map((m) => (
                  <li key={m.muscle_id} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[15px]">
                      <span>{m.name}</span>
                      <span className="text-muted">
                        {m.sets} {m.sets === 1 ? 'set' : 'sets'} · {m.before} last week
                      </span>
                    </div>
                    <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-ink" style={{ width: `${(m.sets / mostSets) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[15px] text-muted">No hard sets logged this week or last week.</p>
            )}
            <p className="m-0 text-[13px] text-muted">
              A hard set is at least one rep at effort 7 or more, counted for the exercise&rsquo;s main muscle. Gym workouts only. This week is still open, and last week is the full seven days.
            </p>
          </section>
        ) : (
          <section aria-labelledby="skills" className="flex min-w-0 flex-[2_1_420px] flex-col gap-3">
            <h2 id="skills" className="m-0 font-display text-[28px] font-normal uppercase leading-none">
              Skills
            </h2>
            {skills.length ? (
              <ul className="m-0 flex list-none flex-col border-t border-line p-0">
                {skills.map((s) => (
                  <li key={s.item_id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3.5 text-[15px]">
                    <span className="text-[16px] font-medium">{s.title}</span>
                    <span className="flex items-center gap-4">
                      <Rating value={Number(s.rating)} />
                      <span className="w-[120px] text-right text-muted">
                        {Number(s.rating).toFixed(1)} / 5 · {s.logs} {s.logs === 1 ? 'log' : 'logs'}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[15px] text-muted">Log a drill in a session to see its rating here.</p>
            )}
            <p className="m-0 text-[13px] text-muted">Your own technique feel, the average of each drill&rsquo;s last 5 logs. Self-reported.</p>
            {active.includes('gym') ? (
              <p className="m-0 text-[15px]">
                You also train in the gym.{' '}
                <Link href="/progress/gym" className="font-medium underline underline-offset-4">
                  See your muscles and gym records
                </Link>
              </p>
            ) : null}
          </section>
        )}

        {gym ? (
          <section aria-labelledby="bw" className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-panel bg-mist p-6">
            <h2 id="bw" className="m-0 text-[20px] font-semibold">
              Body weight
            </h2>
            {bw.length ? (
              <>
                <p className="m-0 flex flex-col gap-1">
                  <span className="font-display text-[36px] leading-none">{kg.format(bw[0]!.kg)} kg</span>
                  <span className="text-[14px] text-ink-soft">
                    Latest, {when(indiaDay.format(new Date(bw[0]!.at)), today)}
                    {bwChange !== null ? ` · ${bwChange === 0 ? 'no change' : `${bwChange > 0 ? 'up' : 'down'} ${kg.format(Math.abs(bwChange))} kg`} over your last ${bw.length} entries` : ''}
                  </span>
                </p>
                <ul aria-label="Recent weights" className="m-0 flex list-none flex-col border-t border-line p-0 text-[15px]">
                  {bw.map((w) => (
                    <li key={w.at} className="flex justify-between border-b border-line py-2">
                      <span>{indiaShort.format(new Date(w.at))}</span>
                      <span>{kg.format(w.kg)} kg</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <WeightForm />
            <p className="m-0 text-[13px] text-muted">Optional. Only you and your current coach see it.</p>
          </section>
        ) : null}
      </div>

      <BestLifts athlete={userId} categories={shown} />

      {fresh ? null : (
        <section aria-labelledby="records" className="flex flex-col gap-3">
          <h2 id="records" className="m-0 font-display text-[28px] font-normal uppercase leading-none">
            Records
          </h2>
          {recs.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line text-[13px] text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Exercise
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Best set
                    </th>
                    {/* Phones drop the starting point, so the table fits without a sideways scroll. */}
                    <th scope="col" className="hidden py-2 pr-3 font-medium sm:table-cell">
                      First logged
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      When
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recs.map((r) => (
                    <tr key={r.itemId} className="border-b border-line">
                      <th scope="row" className="py-2.5 pr-3 font-normal">
                        {r.title}
                      </th>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {bestText({ type: r.type, ...r.best })}
                          {r.isNew ? <span className="rounded-pill bg-volt px-2.5 py-0.5 text-[13px] font-semibold text-ink">New best</span> : null}
                        </span>
                      </td>
                      <td className="hidden py-2.5 pr-3 text-muted sm:table-cell">{bestText({ type: r.type, ...r.first })}</td>
                      <td className="py-2.5">{when(r.best.date, today)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-panel border border-dashed border-line-strong p-6">
              <p className="m-0 text-[16px] text-ink-soft">Log sets in a workout to see your records here.</p>
              <Link href="/today" className={buttonClass({ variant: 'light', size: 'small' })}>
                Go to Today
              </Link>
            </div>
          )}
          <p className="m-0 text-[13px] text-muted">Worked out from your own logs. Self-reported.</p>
        </section>
      )}

      <BrowserWorkouts key={userId} userId={userId} />
      {homeTipDue(days) ? <HomeTip /> : null}
    </>
  );
}
