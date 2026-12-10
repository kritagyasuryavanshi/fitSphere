import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { PhoneShot } from '@/components/phone-shot';
import { h2, h3 } from '@/components/type';
import { db } from '@/lib/db';

export const metadata: Metadata = { title: 'Programs · FitSphere', description: 'Weekly plans built by coaches. You join with your coach’s invite link.' };

// P-Programs (M6-01). Programs are private and joined by invite (M4-05b), so this lists only the programs live
// coaches chose to show on their profile, each linking to its coach. There is no public page per program.
// shortcut: one coach_programs call per live coach; fine for the beta's few coaches, move to one RPC past ~50.
async function ShownPrograms() {
  // Live data: read at request time, never at build time.
  await connection();
  const supabase = db();
  const coaches = await supabase.rpc('find_coaches', {});
  if (coaches.error) throw coaches.error;
  const lists = await Promise.all(coaches.data.slice(0, 24).map((c) => supabase.rpc('coach_programs', { coach: c.coach_id })));
  const programs = lists.flatMap((r, n) => {
    if (r.error) throw r.error;
    const c = coaches.data[n]!;
    return r.data.map((p) => ({ ...p, coachId: c.coach_id, coachName: c.name }));
  });
  if (!programs.length) {
    return (
      <p className="m-0 border border-dashed border-line-strong p-6 text-[16px] text-ink-soft rounded-card">
        No coach shows a program publicly yet. Your coach sends you an invite link to join theirs.
      </p>
    );
  }
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {programs.map((p) => (
        <li key={p.program_id}>
          <Link href={`/coaches/${p.coachId}`} className="flex h-full flex-col gap-2 bg-ink p-6 text-paper transition-transform duration-200 hover:-translate-y-1 hover:text-paper motion-reduce:transition-none">
            <span className="font-display text-[32px] uppercase leading-none">{p.title}</span>
            <span className="text-[14px] text-mist">
              {[`${p.weeks} ${p.weeks === 1 ? 'week' : 'weeks'}`, p.coachName, p.enrolled_band ? `${p.enrolled_band}+ athletes` : null].filter(Boolean).join(' · ')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const steps: [string, string][] = [
  ['Your coach sends you a link', 'Usually on WhatsApp. Each program has its own link.'],
  ['You sign up in a minute', 'With an email link. FitSphere is for adults 18 and over.'],
  ['It shows up in Today', 'Sessions from every program, whatever the sport, in one view.'],
];

export default function ProgramsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <div className="flex max-w-[760px] flex-col gap-3">
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">Programs</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">Weekly plans built by coaches, for boxing, S&amp;C and the gym, in one schedule. You join with your coach’s invite link.</p>
      </div>
      <Suspense fallback={<div className="min-h-[160px]" />}>
        <ShownPrograms />
      </Suspense>
      <section aria-labelledby="how" className="grid items-center gap-10 overflow-hidden bg-mist px-6 pt-10 md:grid-cols-[1fr_auto] md:gap-16 md:px-12 md:pt-12">
        <div className="flex flex-col gap-8 pb-10 md:pb-12">
          <h2 id="how" className={h2}>
            How joining works
          </h2>
          <ol className="m-0 flex list-none flex-col gap-6 p-0">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex items-start gap-5">
                <span aria-hidden="true" className="w-10 flex-none font-display text-[56px] leading-[0.85]">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-[20px] font-semibold">{title}</span>
                  <span className="text-[16px] text-ink-soft">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="m-0 text-[14px] text-muted">The Today screen is an example with sample data.</p>
        </div>
        <PhoneShot src="/images/app/today.jpg" alt="The Today screen: this week’s sessions from two programs and the gym workout for today" className="-mb-1 w-[240px] self-end justify-self-center rounded-b-none border-b-0 md:w-[280px]" />
      </section>
      <section aria-label="For coaches" className="flex flex-wrap items-center justify-between gap-6 bg-volt p-6 md:p-10">
        <h2 className={h3}>Coach athletes already? Build your program here.</h2>
        <Link href="/for-coaches" className={buttonClass()}>
          Coach with FitSphere
        </Link>
      </section>
    </main>
  );
}
