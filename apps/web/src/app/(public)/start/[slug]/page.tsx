import { Button } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { h3 } from '@/components/type';
import { db } from '@/lib/db';
import { snippet } from '@/lib/site';
import { getViewer } from '@/lib/viewer';
import { signInToStart } from '../actions';
import { StartForm } from '../start-form';

export async function generateMetadata({ params }: PageProps<'/start/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await db().rpc('starter_plans');
  const plan = data?.find((p) => p.slug === slug);
  return plan ? { title: `${plan.title}: free ${plan.weeks}-week beginner plan · FitSphere`, description: snippet(plan.summary) } : { title: 'Free plan · FitSphere' };
}

async function Action({ program, slug }: { program: string; slug: string }) {
  const viewer = await getViewer();
  if (viewer?.roles.includes('athlete')) return <StartForm program={program} slug={slug} />;
  if (viewer) return <p className="m-0 text-[16px] text-ink-soft">Plans are for athlete accounts.</p>;
  return (
    <div className="flex flex-col items-start gap-2">
      <form action={signInToStart}>
        <input type="hidden" name="slug" value={slug} />
        <Button type="submit" variant="volt">
          Sign in to start free
        </Button>
      </form>
      <p className="m-0 max-w-[56ch] text-[14px] text-ink-soft">We bring you back to this plan after you sign in. It starts only when you press Start.</p>
      <p className="m-0 max-w-[56ch] text-[14px] text-muted">
        FitSphere is invite only during the beta, for adults 18 and over. No invite yet? Ask the friend or coach who told you about FitSphere to invite you.
      </p>
    </div>
  );
}

async function Plan({ params }: PageProps<'/start/[slug]'>) {
  await connection();
  const { slug } = await params;
  const supabase = db();
  const plans = await supabase.rpc('starter_plans');
  if (plans.error) throw plans.error;
  const plan = plans.data.find((p) => p.slug === slug);
  if (!plan) notFound();
  const sessions = await supabase
    .from('program_sessions')
    .select('id, week, day, title, session_items(position, content_items(title))')
    .eq('version_id', plan.version_id)
    .order('week')
    .order('day');
  if (sessions.error) throw sessions.error;
  const weeks = [...new Set(sessions.data.map((s) => s.week))];
  return (
    <>
      <div className="flex max-w-[760px] flex-col items-start gap-4">
        <Link href="/start" className="text-[14px] text-muted">
          All free plans
        </Link>
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">{plan.title}</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">{plan.summary}</p>
        <Suspense fallback={<div className="min-h-[48px]" />}>
          <Action program={plan.program_id} slug={plan.slug} />
        </Suspense>
      </div>
      <ol className="m-0 grid list-none gap-6 p-0 md:grid-cols-2">
        {weeks.map((w) => (
          <li key={w} className="flex flex-col gap-3 border border-line p-5 rounded-card">
            <h2 className={h3}>Week {w}</h2>
            <ul className="m-0 flex list-none flex-col p-0">
              {sessions.data
                .filter((s) => s.week === w)
                .map((s) => {
                  const drills = [...s.session_items].sort((a, b) => a.position - b.position).map((i) => i.content_items?.title).filter(Boolean);
                  return (
                    <li key={s.id} className="flex flex-col gap-0.5 border-t border-line py-2.5">
                      <span className="text-[16px] font-semibold">{s.title || `Day ${s.day}`}</span>
                      <span className="text-[14px] text-muted">{drills.join(' · ')}</span>
                    </li>
                  );
                })}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function StarterPlanPage(props: PageProps<'/start/[slug]'>) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <Suspense fallback={<div className="min-h-[320px]" />}>
        <Plan {...props} />
      </Suspense>
    </main>
  );
}
