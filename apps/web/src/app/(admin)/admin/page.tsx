import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Stat } from '@/components/stat';
import { ShowMore } from '@/components/show-more';
import { splitCoaches } from '@/lib/coach-board';
import { hiringStatus } from '@/lib/hiring';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Overview · FitSphere Admin' };

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const columns = 'md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1fr)] md:gap-x-4';

// The owner's first screen: how many people, what waits for a decision, and how each coach is doing. Totals only:
// admin_overview and admin_coaches return no athlete's name, log or health data.
async function Overview() {
  const viewer = await requireRole('admin');
  const supabase = await supabaseServer();
  const [totals, coaches, market] = await Promise.all([supabase.rpc('admin_overview').single(), supabase.rpc('admin_coaches'), supabase.rpc('marketplace_open')]);
  if (totals.error) throw totals.error;
  if (coaches.error) throw coaches.error;
  if (market.error) throw market.error;
  const t = totals.data;
  const { coaching, idle } = splitCoaches(coaches.data);

  // Safety and money first, then people who wait for an answer.
  const tasks = [
    { n: t.reports, text: count(t.reports, 'report to read', 'reports to read'), none: 'reports', href: '/admin/reports' },
    { n: t.money_issues, text: count(t.money_issues, 'payment problem to fix', 'payment problems to fix'), none: 'payment problems', href: '/admin/reports' },
    { n: t.payouts_due, text: count(t.payouts_due, 'coach payout to send', 'coach payouts to send'), none: 'payouts', href: '/admin/payouts' },
    { n: t.applications, text: count(t.applications, 'coach application to decide', 'coach applications to decide'), none: 'coach applications', href: '/admin/people' },
    { n: t.credentials, text: count(t.credentials, 'certificate to check', 'certificates to check'), none: 'certificates', href: '/admin/credentials' },
    // Only a reviewer can open the queue.
    { n: t.lessons, text: count(t.lessons, 'lesson to review', 'lessons to review'), none: 'lessons', href: viewer.roles.includes('reviewer') ? '/review' : null },
  ];
  const waiting = tasks.filter((w) => w.n > 0);
  const clear = tasks.filter((w) => w.n === 0).map((w) => w.none);

  return (
    <>
      <section aria-labelledby="waiting" className="flex flex-col gap-3">
        <h2 id="waiting" className="m-0 text-[20px] font-semibold">
          Waiting for you
        </h2>
        {waiting.length ? (
          <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
            {waiting.map((w) =>
              w.href ? (
                <li key={w.text}>
                  <Link href={w.href} className="flex min-h-14 items-center justify-between gap-4 rounded-card border border-line-strong p-4 text-[16px] font-medium hover:border-ink hover:text-ink">
                    {w.text}
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ) : (
                <li key={w.text} className="flex flex-col gap-1 rounded-card border border-line p-4 text-[16px] font-medium">
                  {w.text}
                  <span className="text-[14px] font-normal text-muted">Needs someone with the reviewer role.</span>
                </li>
              ),
            )}
          </ul>
        ) : (
          <p className="m-0 rounded-panel bg-mist p-6 text-[16px] text-ink-soft">Nothing is waiting for you.</p>
        )}
        {waiting.length && clear.length ? <p className="m-0 text-[14px] text-muted">Nothing waiting in: {clear.join(', ')}.</p> : null}
        <p className="m-0 max-w-[80ch] text-[15px] text-ink-soft">
          <span className="font-semibold text-ink">{hiringStatus(market.data)}</span>{' '}
          {market.data ? 'Athletes can send coaches requests and pay.' : 'Nobody can send a new request, pay or start a chat. Coaches bring their own athletes with invite links.'}
        </p>
      </section>

      <dl aria-label="Totals" className="m-0 grid grid-cols-2 gap-2 rounded-panel bg-ink p-3 text-paper md:grid-cols-4 md:p-5">
        <Stat label="People signed up" value={String(t.people)} hint={`${t.people_week} in the last 7 days`} />
        <Stat label="Trained in 7 days" value={String(t.trained_week)} hint={`${count(t.sessions_week, 'session', 'sessions')} finished`} />
        <Stat label="Coaches" value={String(t.coaches)} hint={`${count(t.coached, 'athlete', 'athletes')} in their programs`} />
        <Stat label="Invites not used" value={String(t.invites_waiting)} hint="Invited, not signed up yet" />
      </dl>

      <section aria-labelledby="coaches" className="flex flex-col gap-3">
        <h2 id="coaches" className="m-0 text-[20px] font-semibold">
          Coaches with athletes
        </h2>
        {coaching.length ? (
          <>
            {/* Column names for wide screens; each cell also names itself for screen readers and phones. */}
            <div aria-hidden="true" className={`hidden border-b border-line px-2 pb-2 text-[13px] text-muted md:grid ${columns}`}>
              <span>Coach</span>
              <span>Sports</span>
              <span>Athletes</span>
              <span>Trained in 7 days</span>
              <span>Last session</span>
            </div>
            <ShowMore
              label="Coaches"
              noun="coaches"
              className="m-0 flex list-none flex-col gap-3 p-0 md:gap-0"
              items={coaching.map((c) => (
                <li key={c.id} className={`grid grid-cols-2 gap-x-4 gap-y-2 rounded-card border border-line p-4 text-[15px] md:items-center md:rounded-none md:border-0 md:border-b md:px-2 md:py-3.5 ${columns}`}>
                  <span className="col-span-2 flex flex-wrap items-center gap-2 text-[16px] font-medium md:col-span-1">
                    {c.name ? (
                      <Link href={`/admin/people?q=${encodeURIComponent(c.name)}`} className="underline underline-offset-4 hover:decoration-2">
                        {c.name}
                        <span className="sr-only">: find in People</span>
                      </Link>
                    ) : (
                      'No name yet'
                    )}
                  </span>
                  <span className="col-span-2 text-ink-soft md:col-span-1">{c.sports.length ? c.sports.join(', ') : 'No program yet'}</span>
                  <span className="flex flex-col">
                    <span className="text-[13px] text-muted md:sr-only">Athletes</span>
                    {c.athletes}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[13px] text-muted md:sr-only">Trained in 7 days</span>
                    {count(c.trained_week, 'athlete', 'athletes')}, {count(c.sessions_week, 'session', 'sessions')}
                  </span>
                  <span className="col-span-2 flex flex-col md:col-span-1">
                    <span className="text-[13px] text-muted md:sr-only">Last session</span>
                    {c.last_trained ? day.format(new Date(`${c.last_trained}T00:00:00Z`)) : 'None yet'}
                  </span>
                </li>
              ))}
            />
          </>
        ) : (
          <p className="m-0 rounded-panel bg-mist p-6 text-[16px] text-ink-soft">
            {idle.length ? 'No coach has athletes now.' : 'No coaches yet.'} Invite one on{' '}
            <Link href="/admin/people" className="font-medium underline underline-offset-4">
              People
            </Link>
            , then approve their application there.
          </p>
        )}
        <p className="m-0 max-w-[80ch] text-[13px] text-muted">
          Athletes counts everyone still in a coach&rsquo;s program, also after its last week. &ldquo;Trained in 7 days&rdquo; shows who is active now. Training is logged by the athletes themselves.
        </p>
        {idle.length ? (
          <details className="rounded-card border border-line px-4 py-1">
            <summary className="min-h-11 cursor-pointer py-2.5 text-[16px] font-medium">No athletes now, or suspended ({idle.length})</summary>
            <ShowMore
              label="No athletes now, or suspended"
              noun="coaches"
              className="m-0 flex list-none flex-col p-0 pb-2"
              items={idle.map((c) => (
                <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-line py-2.5 text-[15px]">
                  <span className="flex flex-wrap items-baseline gap-2 font-medium">
                    {c.name ? (
                      <Link href={`/admin/people?q=${encodeURIComponent(c.name)}`} className="underline underline-offset-4 hover:decoration-2">
                        {c.name}
                        <span className="sr-only">: find in People</span>
                      </Link>
                    ) : (
                      'No name yet'
                    )}
                    {c.suspended ? <span className="text-[14px] text-danger">Suspended</span> : null}
                  </span>
                  <span className="text-muted">
                    {c.sports.length ? c.sports.join(', ') : 'No program yet'} · {count(c.athletes, 'athlete', 'athletes')}
                    {c.last_trained ? ` · last session ${day.format(new Date(`${c.last_trained}T00:00:00Z`))}` : ''}
                  </span>
                </li>
              ))}
            />
          </details>
        ) : null}
        <Link href="/admin/videos" className="flex min-h-14 items-center justify-between gap-4 self-start rounded-card border border-line-strong p-4 text-[16px] font-medium hover:border-ink hover:text-ink">
          Videos coaches share with their athletes
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </>
  );
}

export default function OverviewPage() {
  return (
    <main className="wrap flex flex-col gap-8 pb-24 pt-6 md:pt-8">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Overview</h1>
      <Suspense fallback={null}>
        <Overview />
      </Suspense>
    </main>
  );
}
