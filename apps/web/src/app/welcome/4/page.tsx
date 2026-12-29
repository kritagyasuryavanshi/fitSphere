import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { startWithoutPlan } from '@/app/(public)/start/actions';
import { AuthShell } from '../../auth-shell';
import { pendingJoin } from '@/lib/pending-join';
import { pendingPlan } from '@/lib/pending-plan';
import { planFacts, planFit, recommendStarter } from '@/lib/starter';
import { homeFor } from '@/lib/viewer';
import { signUpUser } from '../guard';
import { boxingExperience, gymGoals, gymPlaces, labelOf, liftingExperience, strengthSports, trainingMinutes } from '../options';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';

export const metadata: Metadata = { title: 'You’re in · FitSphere' };

const choice = 'flex flex-col gap-1 border border-line-strong p-4 hover:border-ink rounded-card';

async function Summary() {
  const { supabase, userId, name, roles, sports, answers, stepTwoDone } = await signUpUser();
  // The summary needs the earlier steps, so nobody reaches it by typing the address.
  if (!stepTwoDone) redirect('/welcome/2');
  const strength = strengthSports.filter((s) => sports.includes(s));
  if (strength.some((s) => !answers[s]?.goal)) redirect('/welcome/3');
  const [{ data: categories }, { data: basics }, { data: consents }, starters, code, chosenSlug] = await Promise.all([
    supabase.from('categories').select('id, name, is_live').order('sort'),
    supabase.from('athlete_basics').select('days_per_week, equipment, injury_notes').eq('user_id', userId).maybeSingle(),
    supabase.from('consents').select('purpose, granted').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.rpc('starter_plans'),
    pendingJoin(),
    pendingPlan(),
  ]);
  if (starters.error) throw starters.error;
  // Rows come newest first, so the first one per purpose is the current answer.
  const current = (purpose: string) => consents?.find((c) => c.purpose === purpose)?.granted ? 'Shared' : 'Not shared';

  const rows: [string, string][] = [['Training', (categories ?? []).filter((c) => sports.includes(c.id)).map((c) => c.name).join(', ')]];
  const goal = strength[0] ? answers[strength[0]] : undefined;
  if (goal) {
    rows.push(['Training goal', `${labelOf(gymGoals, goal.goal)}, ${labelOf(gymPlaces, goal.place).toLowerCase()}`]);
    rows.push(['Lifting experience', labelOf(liftingExperience, goal.lifting)]);
  }
  if (answers.boxing?.experience) rows.push(['Boxing experience', labelOf(boxingExperience, answers.boxing.experience)]);
  if (basics) rows.push(['Days a week', String(basics.days_per_week)]);
  const minutes = sports.map((s) => answers[s]?.minutes).find(Boolean);
  if (minutes) rows.push(['Time for one session', labelOf(trainingMinutes, minutes)]);
  if (ASK_AI_VISIBLE) rows.push(['Injury notes for AI', current('ai_health_personalisation')]);
  if (ASK_AI_VISIBLE && sports.includes('gym')) rows.push(['Weight and height for AI', current('ai_body_metrics')]);

  // The plan they chose before signing in comes first, with an honest word on the fit; otherwise our suggestion.
  // Nothing starts here: the link opens the plan, and Start is on that page.
  const prefs = sports.map((id) => ({ category_id: id, answers: answers[id] }));
  const about = { days: basics?.days_per_week, equipment: basics?.equipment, limits: !!basics?.injury_notes };
  const chosen = starters.data.find((p) => p.slug === chosenSlug);
  const suggested = recommendStarter(prefs, (categories ?? []).filter((c) => c.is_live), starters.data, about);
  const plan = chosen ?? suggested.plan;
  const { fit, notes } = chosen ? planFit(chosen.slug, chosen.category_id, prefs, about) : suggested;
  const planTitle = chosen ? 'The plan you chose' : fit === 'match' ? 'A free plan that fits' : fit === 'close' ? 'The closest free plan' : 'No free plan fits yet';

  return (
    <>
      <h1 className="m-0 font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[84px] md:leading-[0.9]">You’re in, {name}</h1>
      <dl className="m-0 border-t border-line">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4 border-b border-line py-3 text-[15px]">
            <dt className="text-muted">{term}</dt>
            <dd className="m-0 text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/welcome/1" className="self-start text-[15px] font-medium underline">
        Change answers
      </Link>
      {roles.includes('athlete') ? (
        <section aria-labelledby="fit" className="mt-4 flex flex-col items-start gap-3 rounded-panel bg-mist p-5">
          <h2 id="fit" className="m-0 text-[20px] font-medium">
            {planTitle}
          </h2>
          {plan ? (
            <>
              <p className="m-0 font-display text-[32px] uppercase leading-none">{plan.title}</p>
              <p className="m-0 text-[14px] text-ink-soft">{[`${plan.weeks} weeks`, planFacts(plan.slug)].filter(Boolean).join(' · ')}</p>
            </>
          ) : null}
          {notes.length ? (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px] text-ink-soft">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : null}
          <Link href={plan ? `/start/${plan.slug}` : '/train'} className={buttonClass({ variant: 'volt' })}>
            {plan ? 'See the plan and start' : 'Find one session for your time'}
          </Link>
          {plan ? null : (
            <Link href="/learn" className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
              Pick single lessons instead
            </Link>
          )}
        </section>
      ) : null}
      <h2 className="m-0 mt-4 text-[20px] font-medium">How do you want to start?</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {/* Without an open invite, Today has the box to paste a link into. */}
        <Link href={code ? `/join/${code}` : homeFor(roles)} className={choice}>
          <span className="text-[16px] font-medium">{code ? 'Join your coach’s program' : 'I have a coach’s invite link'}</span>
          <span className="text-[14px] text-muted">{code ? 'See the program, then join' : 'Join their program'}</span>
        </Link>
        {/* A form, not a link: it also drops the plan they chose earlier, so the next sign-in does not bring it back. */}
        <form action={startWithoutPlan} className="flex">
          <button type="submit" className={`${choice} w-full cursor-pointer text-left`}>
            <span className="text-[16px] font-medium">Start on my own</span>
            <span className="text-[14px] text-muted">Lessons and drills, no coach yet</span>
          </button>
        </form>
      </div>
    </>
  );
}

export default function ReadyPage() {
  return (
    <AuthShell
      back={{ href: '/welcome/3', label: 'Back' }}
      slogan="Ready to train."
      step={{ now: 4, of: 4 }}
    >
      <Suspense fallback={null}>
        <Summary />
      </Suspense>
    </AuthShell>
  );
}
