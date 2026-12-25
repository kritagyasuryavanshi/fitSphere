import { formatInr, indiaToday, programDay } from '@fitsphere/core';
import { buttonClass, Tag, type TagVariant } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CoachCard, initial } from '@/components/coach-card';
import { shortDate } from '@/lib/dates';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { openConversation } from '@/app/(account)/messages/actions';
import { withdrawRequest } from './actions';

export const metadata: Metadata = { title: 'Your coaching · FitSphere' };

const STATUS: Record<string, [string, TagVariant]> = {
  requested: ['Waiting for the coach', 'outline'],
  accepted: ['Accepted · pay to start', 'success'],
  active: ['Active', 'success'],
  cancelling: ['Cancelled · runs to the end of the paid month', 'outline'],
  ended: ['Ended', 'outline'],
  declined: ['Declined', 'outline'],
  withdrawn: ['Withdrawn', 'outline'],
  expired: ['Expired', 'outline'],
  lapsed: ['Ended · payment failed', 'outline'],
  refunded: ['Refunded', 'outline'],
};

// The athlete's hire requests and coaching, newest first. RLS also returns a coach's incoming requests (every coach
// is an athlete too), so the query keeps the ones where this person is the athlete.
async function Coaching() {
  const viewer = await requireRole('athlete');
  const supabase = await supabaseServer();
  const [engagements, programs, found, shortlist] = await Promise.all([
    supabase
      .from('engagements')
      .select('id, coach_id, package_title, package_kind, price_paise, start_date, status, created_at, paid_through, subscriptions(status), orders(payments(refunds(status))), stories(id)')
      .eq('athlete_id', viewer.userId)
      .order('created_at', { ascending: false }),
    supabase.rpc('my_programs'),
    supabase.rpc('find_coaches', { sort: 'best' }),
    supabase.from('shortlists').select('coach_id'),
  ]);
  for (const r of [engagements, programs, found, shortlist]) if (r.error) throw r.error;
  const data = engagements.data!;
  // Programs a coach invited this athlete into, or assigned to them; FitSphere's own plans have no coach name.
  const coached = programs.data!.filter((p) => p.coach_name);
  const mine = new Set([viewer.userId, ...data.map((g) => g.coach_id)]);
  const listed = new Set(shortlist.data!.map((r) => r.coach_id));
  const others = found.data!.filter((c) => !mine.has(c.coach_id)).slice(0, 3);

  const compare = (
    <section aria-labelledby="compare" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="compare" className="m-0 font-display text-[32px] font-normal uppercase leading-none">
            {coached.length || data.length ? 'Compare other coaches' : 'Coaches on FitSphere'}
          </h2>
          <p className="m-0 text-[15px] text-muted">Order never depends on payment. Ratings come only from paying clients.</p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/shortlist" className="text-[15px] font-medium underline underline-offset-4">
            Your shortlist
          </Link>
          <Link href="/coaches" className="text-[15px] font-medium underline underline-offset-4">
            See all coaches
          </Link>
        </div>
      </div>
      {others.length ? (
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
          {others.map((c) => (
            <CoachCard key={c.coach_id} c={c} shortlist={{ on: listed.has(c.coach_id), signedIn: true }} />
          ))}
        </ul>
      ) : (
        <p className="m-0 bg-mist p-6 text-[16px] text-ink-soft rounded-card">No other coaches are live yet. New coaches appear here once FitSphere approves them.</p>
      )}
    </section>
  );

  const today = indiaToday();
  const yourCoach = coached.length ? (
    <section aria-labelledby="your-coach" className="flex flex-col gap-4">
      <h2 id="your-coach" className="m-0 font-display text-[32px] font-normal uppercase leading-none">
        {coached.length === 1 ? 'Your coach' : 'Your coaches'}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {coached.map((p) => {
          const at = programDay(p.start_date, p.weeks, today);
          const share = at ? Math.round((at.week / p.weeks) * 100) : 100;
          return (
            <li key={p.enrollment_id} className="rounded-panel grid gap-6 bg-ink p-6 text-paper md:grid-cols-[auto_1fr_auto] md:items-center md:p-8">
              <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-volt font-display text-[28px] text-ink md:size-20 md:text-[40px]">
                {initial(p.coach_name)}
              </span>
              <div className="flex min-w-0 flex-col gap-2">
                <p className="m-0 font-display text-[36px] uppercase leading-none md:text-[44px]">{p.coach_name}</p>
                <p className="m-0 text-[16px] text-[#d0d0d2]">
                  {p.title} · {at ? `week ${at.week} of ${p.weeks}` : 'finished'}
                </p>
                <div role="progressbar" aria-label={`${p.title}: how far through`} aria-valuenow={share} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-1.5 max-w-[420px] bg-ink-soft">
                  <div className="h-full bg-volt" style={{ width: `${share}%` }} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/today" className={buttonClass({ variant: 'volt' })}>
                  Open Today
                </Link>
                <Link href="/account/feedback" className="flex min-h-11 items-center text-[15px] font-medium text-paper underline underline-offset-4">
                  Coach feedback
                </Link>
                <Link href="/account/programs" className="flex min-h-11 items-center text-[15px] font-medium text-paper underline underline-offset-4">
                  Program details
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  ) : null;

  if (!data.length) {
    return (
      <>
        {yourCoach ?? (
          <section className="rounded-panel flex flex-col items-start gap-4 bg-ink p-8 text-paper md:p-10">
            <p className="m-0 font-display text-[40px] uppercase leading-none md:text-[56px]">No coaching yet.</p>
            <p className="m-0 max-w-[560px] text-[17px] text-[#d0d0d2]">
              Has your coach sent you an invite link? Open it, and their program shows up here and in Today. During the beta you can browse and shortlist coaches; hiring opens later.
            </p>
            <Link href="/coaches" className={buttonClass({ variant: 'volt' })}>
              Browse coaches
            </Link>
          </section>
        )}
        {compare}
      </>
    );
  }
  const names = await Promise.all(data.map((g) => (g.coach_id ? supabase.rpc('coach_public_name', { coach: g.coach_id }) : Promise.resolve({ data: null, error: null }))));
  for (const n of names) if (n.error) throw n.error;
  // What the athlete can get back now, under the owner's terms (refund_quote); only running coaching can qualify.
  const quotes = await Promise.all(
    data.map((g) => (g.status === 'active' || g.status === 'cancelling' ? supabase.rpc('refund_quote', { engagement: g.id }) : Promise.resolve({ data: null, error: null }))),
  );
  for (const q of quotes) if (q.error) throw q.error;
  // Coaching with a finished paid period that is not yet reviewed (can_review).
  const reviewable = await Promise.all(data.map((g) => (g.coach_id && g.paid_through ? supabase.rpc('can_review', { engagement: g.id }) : Promise.resolve({ data: false, error: null }))));
  for (const r of reviewable) if (r.error) throw r.error;

  return (
    <>
    {yourCoach}
    <section aria-labelledby="hired" className="flex flex-col gap-4">
    <h2 id="hired" className="m-0 font-display text-[32px] font-normal uppercase leading-none">
      Paid coaching
    </h2>
    <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
      {data.map((g, i) => {
        const [label, variant] = STATUS[g.status] ?? [g.status, 'outline'];
        // One conversation per coach, so one Message button: on the newest engagement with them.
        const firstWithCoach = data.findIndex((x) => x.coach_id === g.coach_id) === i;
        const coach = names[i].data ?? 'Your coach';
        const refundable = quotes[i].data;
        const refunding = g.orders?.some((o) => o.payments?.some((p) => p.refunds?.some((r) => r.status === 'requested')));
        return (
          <li key={g.id} className="flex flex-col items-start gap-2 border border-line p-5 rounded-card">
            <div className="flex w-full items-center gap-4">
              <span aria-hidden="true" className="flex size-12 flex-none items-center justify-center rounded-full bg-ink font-display text-[22px] text-volt">
                {initial(coach)}
              </span>
              <div className="flex min-w-0 flex-col items-start gap-1">
                <p className="m-0 text-[20px] font-semibold">
                  {g.coach_id && names[i].data ? <Link href={`/coaches/${g.coach_id}`}>{coach}</Link> : coach}
                </p>
                <Tag variant={variant}>{label}</Tag>
              </div>
            </div>
            <p className="m-0 text-[15px] text-muted">
              {g.package_title}, {formatInr(g.price_paise)}
              {g.package_kind === 'monthly' ? ' a month' : ''} · starts {g.start_date}
            </p>
            {g.status === 'active' && g.paid_through ? (
              <p className="m-0 text-[15px]">
                {g.subscriptions?.status === 'pending'
                  ? `Your last payment did not go through. We will try again; coaching is paused until it does.`
                  : g.package_kind === 'monthly' && g.subscriptions?.status === 'active'
                    ? `Renews monthly · next payment ${formatInr(g.price_paise)} on ${shortDate(g.paid_through, 1)}`
                    : `Runs until ${shortDate(g.paid_through)}`}
              </p>
            ) : null}
            {g.status === 'cancelling' && g.paid_through ? <p className="m-0 text-[15px]">Coaching until {shortDate(g.paid_through)}. No more payments are taken.</p> : null}
            {refunding && (g.status === 'active' || g.status === 'cancelling') ? (
              <p className="m-0 text-[15px]">Refund requested. Coaching ends when the refund goes through.</p>
            ) : null}
            {g.status === 'accepted' ? (
              <Link href={`/coaching/${g.id}/pay`} className={`${buttonClass()} self-start`}>
                Pay {formatInr(g.price_paise)}
              </Link>
            ) : null}
            {g.coach_id && firstWithCoach ? (
              <form action={openConversation}>
                <input type="hidden" name="engagement" value={g.id} />
                <button type="submit" className="text-[15px] font-medium underline underline-offset-4">
                  Message {coach}
                </button>
              </form>
            ) : null}
            {g.status === 'active' && g.package_kind === 'monthly' ? (
              <Link href={`/coaching/${g.id}/cancel`} className="self-start text-[15px] font-medium text-danger underline underline-offset-4">
                Cancel coaching
              </Link>
            ) : null}
            {g.stories ? (
              <Link href={`/coaching/${g.id}/story`} className="self-start text-[15px] font-medium underline underline-offset-4">
                Read the story {coach} wrote about you
              </Link>
            ) : null}
            {reviewable[i].data ? (
              <Link href={`/coaching/${g.id}/review`} className="self-start text-[15px] font-medium underline underline-offset-4">
                Review {coach}
              </Link>
            ) : null}
            {refundable ? (
              <Link href={`/coaching/${g.id}/refund`} className="self-start text-[15px] font-medium underline underline-offset-4">
                Ask for a refund
              </Link>
            ) : null}
            {g.status === 'requested' || g.status === 'accepted' ? (
              <form action={withdrawRequest}>
                <input type="hidden" name="engagement" value={g.id} />
                <button type="submit" className="text-[15px] font-medium underline underline-offset-4">
                  Withdraw request
                </button>
              </form>
            ) : null}
          </li>
        );
      })}
    </ul>
    </section>
    {compare}
    </>
  );
}

export default function CoachingPage() {
  return (
    <main className="wrap flex flex-col gap-12 pb-24 pt-6 md:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Your coaching</h1>
          <p className="m-0 text-[17px] text-ink-soft">Your coach, your plan, and other coaches to compare.</p>
        </div>
        <Link href="/messages" className={buttonClass({ variant: 'light' })}>
          Messages
        </Link>
      </div>
      <Suspense fallback={null}>
        <Coaching />
      </Suspense>
    </main>
  );
}
