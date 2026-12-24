import { buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { connection } from 'next/server';
import { eyebrow, h2, lead } from '@/components/type';
import { db } from '@/lib/db';
import { describePrescription, type Numbers, type PrescriptionType } from '@/lib/program-draft';
import { planFacts } from '@/lib/starter';

/** The real first session of a free plan, read from the database, so a visitor sees what training here is like. */
export async function SampleSession() {
  await connection();
  const supabase = db();
  const plans = await supabase.rpc('starter_plans');
  if (plans.error) throw plans.error;
  // Boxing Foundations needs no equipment, so any visitor could do its first day.
  const plan = plans.data.find((p) => p.slug === 'boxing-foundations') ?? plans.data[0];
  if (!plan) return null;
  const first = await supabase
    .from('program_sessions')
    .select('title, session_items(position, type, prescription, cue, content_items(title, slug, disciplines(category_id)))')
    .eq('version_id', plan.version_id)
    .order('week')
    .order('day')
    .order('position')
    .limit(1)
    .maybeSingle();
  if (first.error) throw first.error;
  if (!first.data) return null;
  const items = [...first.data.session_items].sort((a, b) => a.position - b.position);
  return (
    <section id="sample" aria-labelledby="sample-h" className="scroll-mt-16">
      <div className="wrap grid grid-cols-1 items-start gap-x-6 gap-y-8 py-14 md:grid-cols-12 md:py-20">
        <div className="flex flex-col items-start gap-5 md:col-span-5">
          <p className={eyebrow}>A real session, no account needed</p>
          <h2 id="sample-h" className={h2}>
            {first.data.title || 'Your first session'}
          </h2>
          <p className={`${lead} text-ink-soft`}>
            Day 1 of {plan.title}. {planFacts(plan.slug)}.
          </p>
          <Link href={`/start/${plan.slug}`} className={buttonClass({ variant: 'volt' })}>
            See all {plan.weeks} weeks
          </Link>
        </div>
        <ol className="m-0 flex list-none flex-col border-t border-line p-0 md:col-span-7">
          {items.map((it) => (
            <li key={it.position} className="flex flex-col gap-1 border-b border-line py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                {it.content_items?.disciplines ? (
                  <Link href={`/learn/${it.content_items.disciplines.category_id}/${it.content_items.slug}`} className="text-[17px] font-semibold underline-offset-4 hover:underline">
                    {it.content_items.title}
                  </Link>
                ) : null}
                <span className="text-[14px] text-muted">{describePrescription(it.type as PrescriptionType, it.prescription as Numbers)}</span>
              </div>
              {it.cue ? <span className="text-[15px] text-ink-soft">{it.cue}</span> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
