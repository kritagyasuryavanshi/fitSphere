import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AI_LABEL, GENERAL_LABEL } from '@/lib/ai/answer';
import { aiModel } from '@/lib/ai/model';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';
import { isUuid } from '@/lib/programs';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { addToToday } from './actions';
import { AskForm } from './ask-form';

export const metadata: Metadata = { title: 'Ask AI · FitSphere' };

// Starting points for a first question; each opens the box filled in.
const STARTERS = ['How do I keep my guard up when I am tired?', 'How should I warm up before boxing?', 'How do I make my jab faster?', 'How many rest days do I need a week?'];

type Stored = { text?: string; citations?: { id: string; title: string; href: string }[] };

// C-AI: the AI guide. Past questions, the chosen answer with its citations and Add to Today, and the question box.
// RLS shows each athlete only their own questions.
async function Ask({ searchParams }: PageProps<'/ask'>) {
  await requireRole('athlete');
  const { q, added, ask: asked } = await searchParams;
  const prefill = typeof asked === 'string' ? asked.slice(0, 500) : '';
  const supabase = await supabaseServer();
  const [history, left, limit] = await Promise.all([
    supabase
      .from('ai_questions')
      .select('id, question, kind, answer, created_at')
      .eq('status', 'answered')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase.rpc('ai_questions_left'),
    supabase.rpc('ai_daily_limit'),
  ]);
  for (const r of [history, left, limit]) if (r.error) throw r.error;
  const chosen =
    history.data!.find((h) => h.id === (typeof q === 'string' && isUuid(q) ? q : undefined)) ??
    history.data![0];
  const stored = (chosen?.answer ?? {}) as Stored;
  const citations = stored.citations ?? [];
  const model = aiModel();
  const on = model !== null;

  return (
    <div className="grid gap-8 md:grid-cols-[280px_1fr]">
      <nav aria-label="Past questions" className="order-2 self-start bg-mist p-5 md:order-1 rounded-card">
        <details open>
          <summary className="cursor-pointer text-[15px] font-semibold md:pointer-events-none md:list-none">
            Past questions
          </summary>
          {history.data!.length ? (
            <ul className="m-0 mt-3 flex list-none flex-col gap-1 p-0">
              {history.data!.map((h) => (
                <li key={h.id}>
                  <Link
                    href={`/ask?q=${h.id}`}
                    aria-current={h.id === chosen?.id ? 'page' : undefined}
                    className={`line-clamp-2 block min-h-11 px-3 py-2.5 text-[15px] ${h.id === chosen?.id ? 'bg-paper font-semibold' : 'text-ink-soft hover:bg-paper'}`}
                  >
                    {h.question}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 mt-2 text-[14px] text-muted">Your questions will show here.</p>
          )}
        </details>
      </nav>

      <div className="order-1 flex min-w-0 flex-col gap-8 md:order-2">
        {chosen ? (
          <article aria-label="Answer" className="flex flex-col gap-4">
            <p className="m-0 max-w-[85%] self-end rounded-[20px] rounded-br-[4px] bg-ink px-5 py-3 text-[16px] text-paper">{chosen.question}</p>
            <div className="flex flex-col gap-3 rounded-panel border border-line p-6">
              <p className="m-0 text-[13px] font-semibold uppercase tracking-wide text-muted">
                {chosen.kind === 'referral' || chosen.kind === 'ed_referral'
                  ? 'Safety · no diagnosis'
                  : chosen.kind === 'general'
                    ? GENERAL_LABEL
                    : chosen.kind === 'answer'
                      ? `${AI_LABEL} · based on ${citations.length} coach-verified ${citations.length === 1 ? 'lesson' : 'lessons'}`
                      : AI_LABEL}
              </p>
              <p className="m-0 max-w-[68ch] whitespace-pre-line text-[17px] leading-[1.6]">{stored.text}</p>
              {chosen.kind === 'referral' ? (
                <p className="m-0 text-[14px] text-muted">
                  If you train in a coach&apos;s program, they can see that you reported pain.
                </p>
              ) : null}
              {citations.length ? (
                <section aria-labelledby="practise" className="mt-2 flex flex-col gap-3 border-t border-line pt-4">
                  <h2 id="practise" className="m-0 text-[16px] font-semibold">
                    Practise this
                  </h2>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {citations.map((c) => (
                      <li key={c.id}>
                        <Link href={c.href} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-line-strong px-4 text-[15px] font-medium hover:border-ink">
                          {c.title} <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <form action={addToToday}>
                    <input type="hidden" name="question" value={chosen.id} />
                    {citations.map((c) => (
                      <input key={c.id} type="hidden" name="item" value={c.id} />
                    ))}
                    <button type="submit" className={buttonClass({ variant: 'volt', size: 'small' })}>
                      {citations.length === 1 ? 'Add to Today' : 'Add all to Today'}
                    </button>
                  </form>
                  {added === undefined ? null : Number(added) > 0 ? (
                    <p role="status" className="m-0 text-[14px] text-success">
                      Added to{' '}
                      <Link href="/today" className="underline underline-offset-4">
                        Today
                      </Link>
                      .
                    </p>
                  ) : (
                    <p role="status" className="m-0 text-[14px] text-muted">
                      Already on{' '}
                      <Link href="/today" className="underline underline-offset-4">
                        Today
                      </Link>
                      , or Today is full (10 a day).
                    </p>
                  )}
                </section>
              ) : null}
            </div>
          </article>
        ) : null}

        <div className="flex flex-col gap-4 bg-mist p-5 md:p-6 rounded-card">
          {on ? (
            <AskForm key={chosen?.id ?? 'none'} left={left.data ?? 0} limit={limit.data ?? 5} prefill={prefill} />
          ) : (
            <p className="m-0 text-[15px] text-muted">The AI guide is not switched on yet.</p>
          )}
          {on && !history.data!.length && !prefill ? (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-[14px] font-medium text-muted">Try one of these</p>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {STARTERS.map((q) => (
                  <li key={q}>
                    <Link href={`/ask?ask=${encodeURIComponent(q)}`} className="inline-flex min-h-11 items-center rounded-pill bg-paper px-4 text-[15px] hover:text-ink hover:outline hover:outline-1 hover:outline-ink">
                      {q}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {model?.minimal ? (
            <p className="m-0 text-[13px] text-muted">
              Answers come from Google Gemini. Google may use questions to improve its products, so do not include health details or anything personal.
            </p>
          ) : null}
        </div>

        <details className="border-t border-line pt-4">
          <summary className="cursor-pointer text-[15px] font-semibold">How the AI guide works</summary>
          <p className="m-0 mt-2 max-w-[68ch] text-[15px] text-ink-soft">
            It answers from reviewed FitSphere lessons and links them. With no lesson, it gives general guidance, marked as such, and never amounts of food, drink or supplements. It never diagnoses injuries.
          </p>
        </details>
      </div>
    </div>
  );
}

export default function AskPage(props: PageProps<'/ask'>) {
  if (!ASK_AI_VISIBLE) notFound();
  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-4 pb-24 pt-8 md:px-10">
      <div className="flex flex-col gap-2">
        <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Ask AI</h1>
        <p className="m-0 max-w-[620px] text-[17px] text-ink-soft">Ask about technique, training and recovery. Answers link the coach-checked lessons they come from.</p>
      </div>
      <Suspense fallback={null}>
        <Ask {...props} />
      </Suspense>
    </main>
  );
}
