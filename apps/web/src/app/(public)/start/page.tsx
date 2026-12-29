import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { db } from '@/lib/db';
import { planFacts } from '@/lib/starter';

export const metadata: Metadata = {
  title: 'Free beginner workout plans: boxing, strength, gym · FitSphere',
  description: 'Free beginner plans from FitSphere. No coach needed: pick your sport and start with week 1.',
};

// New-user path M3 (docs/plans/new-user-path.md): free FitSphere plans, open to everyone to read.
async function Plans() {
  // Live data: read at request time, never at build time.
  await connection();
  const supabase = db();
  const [plans, sports] = await Promise.all([supabase.rpc('starter_plans'), supabase.from('categories').select('id, name')]);
  if (plans.error) throw plans.error;
  if (sports.error) throw sports.error;
  const names = new Map(sports.data.map((c) => [c.id, c.name]));
  if (!plans.data.length) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line-strong p-6">
        <p className="m-0 text-[16px] text-ink-soft">The first plans open soon. Start with a lesson.</p>
        <Link href="/learn" className={buttonClass({ variant: 'volt' })}>
          Open the lessons
        </Link>
      </div>
    );
  }
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {plans.data.map((p) => (
        <li key={p.program_id}>
          <Link href={`/start/${p.slug}`} className="flex h-full flex-col gap-3 bg-ink p-6 text-paper transition-transform duration-200 hover:-translate-y-1 hover:text-paper motion-reduce:transition-none">
            <span className="text-[14px] uppercase tracking-wide text-volt">{names.get(p.category_id)}</span>
            <span className="font-display text-[32px] uppercase leading-none">{p.title}</span>
            <span className="text-[15px] text-mist">{p.summary}</span>
            <span className="mt-auto text-[14px] text-mist">{[`${p.weeks} weeks`, planFacts(p.slug), 'Free'].filter(Boolean).join(' · ')}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function StartPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <div className="flex max-w-[760px] flex-col gap-3">
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">Start training</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">
          New to your sport? Pick a free plan and start with week 1. Each session tells you what to do and how to do it well. No coach is needed, and hiring one is not open during the beta.
        </p>
      </div>
      <Suspense fallback={<div className="min-h-[160px]" />}>
        <Plans />
      </Suspense>
    </main>
  );
}
