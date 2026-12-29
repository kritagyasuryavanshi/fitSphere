import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense, type CSSProperties } from 'react';
import { db } from '@/lib/db';
import { NutritionDisclaimer } from './disclaimer';
import { GuidesMoment } from './guides-moment';
import { Plate } from './plate';

export const metadata: Metadata = {
  title: 'Nutrition for boxing and gym training · FitSphere',
  description: 'Type what you ate and see its protein and calories. Plan a meal for your budget, with protein and water calculators and simple guides to eating for training. No meal plans.',
};

// The total wait for the guides, retries included. The page keeps loading until they settle, which can hold up the meal box.
const GUIDES_DEADLINE_MS = 3000;

// Returns null on failure. An error thrown here would reach the route error boundary and remove Plate, losing an unsaved meal.
async function loadGuides() {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // The abort stops the request. The race ends the wait even if the request or a retry ignores the abort.
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('Nutrition guides deadline passed'));
        controller.abort();
      }, GUIDES_DEADLINE_MS);
    });
    const { data, error } = await Promise.race([
      db().from('content_items').select('slug, title, summary').eq('kind', 'guide').eq('status', 'published').order('title').abortSignal(controller.signal),
      deadline,
    ]);
    if (!error) return data;
    console.error('Nutrition guides query failed', error.code);
  } catch (error) {
    // Next's own control-flow errors must pass through.
    unstable_rethrow(error);
    console.error('Nutrition guides request failed');
  } finally {
    clearTimeout(timer);
  }
  return null;
}

async function Guides() {
  await connection();
  const guides = await loadGuides();
  if (!guides) {
    // No reload advice: reloading could lose an unsaved meal.
    return (
      <p role="status" className="m-0 min-h-[160px] text-[16px] text-ink-soft">
        The guides aren’t available right now. You can keep logging your meal.
      </p>
    );
  }
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
      {guides.map((g) => (
        <li key={g.slug}>
          <Link href={`/learn/sc/${g.slug}`} className="lift flex h-full flex-col gap-2 rounded-card border border-line bg-paper p-5 hover:border-ink">
            <span className="text-[20px] font-semibold">{g.title}</span>
            <span className="text-[15px] text-ink-soft">{g.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// The kit tokens the letters-assemble moment's CSS reads, mapped to FitSphere's.
const statementVars = { '--display-weight': '400', '--ink': 'var(--color-ink)', '--muted': 'var(--color-ink-soft)', '--t-lead': '18px', '--s-6': '24px' } as CSSProperties;
const screen = 'flex flex-col justify-center py-16 md:py-24';

export default function NutritionPage() {
  return (
    <main>
      {/* "Log meal" on Today links here. */}
      <section id="log" data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex flex-col gap-1 py-4 md:gap-2 md:py-10">
          {/* No fade on the title and text: they are the largest first paint, so they show at once. It also names the meal box below. */}
          <h1 id="log-title" className="m-0 font-display text-[36px] font-normal uppercase leading-[0.94] md:text-[72px]">
            What did you eat?
          </h1>
          <p className="m-0 text-[16px] text-mist">Type it, check it, save it. Nothing is sent to us.</p>
        </div>
      </section>

      <section aria-label="Meal log and tools" className="bg-mist">
        <div className="wrap flex flex-col gap-5 py-4 md:py-10">
          <Plate />
          <NutritionDisclaimer />
        </div>
      </section>

      <section id="guides" aria-labelledby="guidesh" data-moment="letters-assemble" style={statementVars}>
        <div className={`wrap ${screen} gap-12`}>
          <div className="flex flex-col">
            <h2 id="guidesh" className="mo-la__type uppercase" style={{ fontSize: 'clamp(48px, 8vw, 128px)' }}>
              Nutrition guides, no meal plans
            </h2>
            <p className="mo-la__sub">Short guides to eating and drinking for training. No counting.</p>
          </div>
          <Suspense fallback={<div className="min-h-[160px]" />}>
            <Guides />
          </Suspense>
          <Link href="/nutrition/water" className={`${buttonClass({ variant: 'volt' })} self-start`}>
            Work out your water
          </Link>
        </div>
        {/* The dealt moment, letters-assemble, mounts when this section is near the screen. */}
        <GuidesMoment />
      </section>
    </main>
  );
}
