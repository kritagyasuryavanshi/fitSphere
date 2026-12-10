import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { h2 } from '@/components/type';
import { db } from '@/lib/db';
import { NutritionDisclaimer } from './disclaimer';

export const metadata: Metadata = {
  title: 'Nutrition and diet · FitSphere',
  description: 'Simple guides to eating and drinking for training, with protein and water calculators. No meal plans, no counting.',
};

async function Guides() {
  await connection();
  const { data, error } = await db().from('content_items').select('slug, title, summary').eq('kind', 'guide').eq('status', 'published').order('title');
  if (error) throw error;
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
      {data.map((g) => (
        <li key={g.slug}>
          <Link href={`/learn/sc/${g.slug}`} className="flex h-full flex-col gap-2 border border-line p-5 hover:border-ink rounded-card">
            <span className="text-[20px] font-semibold">{g.title}</span>
            <span className="text-[15px] text-ink-soft">{g.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const tools: [string, string, string][] = [
  ['/nutrition/protein', 'Protein calculator', 'Your daily protein range and how much to eat at each meal.'],
  ['/nutrition/water', 'Water calculator', 'How much to drink each day, before training, and after it.'],
];

export default function NutritionPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <div className="flex max-w-[760px] flex-col gap-3">
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">Nutrition and diet</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">Eat and drink to train well. Short guides and two calculators that run on your phone. Nothing you enter is saved or sent.</p>
      </div>
      <NutritionDisclaimer />
      <section aria-labelledby="tools" className="flex flex-col gap-4">
        <h2 id="tools" className={h2}>
          Calculators
        </h2>
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
          {tools.map(([href, title, text]) => (
            <li key={href}>
              <Link href={href} className="flex h-full flex-col gap-2 bg-ink p-6 text-paper hover:text-paper">
                <span className="font-display text-[32px] uppercase leading-none">{title}</span>
                <span className="text-[15px] text-mist">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="guides" className="flex flex-col gap-4">
        <h2 id="guides" className={h2}>
          Guides
        </h2>
        <Suspense fallback={<div className="min-h-[160px]" />}>
          <Guides />
        </Suspense>
      </section>
    </main>
  );
}
