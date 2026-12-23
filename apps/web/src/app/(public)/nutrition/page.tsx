import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense, type CSSProperties } from 'react';
import { eyebrow, h2, lead } from '@/components/type';
import { db } from '@/lib/db';
import { NutritionDisclaimer } from './disclaimer';
import { GuidesMoment } from './guides-moment';
import { Plate } from './plate';

export const metadata: Metadata = {
  title: 'Nutrition for boxing and gym training · FitSphere',
  description: 'Choose a meal that fits your budget, with protein and water calculators and simple guides to eating for training. No meal plans.',
};

async function Guides() {
  await connection();
  const { data, error } = await db().from('content_items').select('slug, title, summary').eq('kind', 'guide').eq('status', 'published').order('title');
  if (error) throw error;
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
      {data.map((g) => (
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
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

export default function NutritionPage() {
  return (
    <main>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex flex-col justify-center py-7 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-4 md:col-span-7 md:gap-6">
            {/* No fade on the title and text: they are the largest first paint, so they show at once. */}
            <h1 className="m-0 font-display text-[40px] font-normal uppercase leading-[0.94] md:text-[clamp(64px,6.4vw,104px)]">
              Nutrition for <span className="text-volt">boxing and gym training.</span>
            </h1>
            <p className={`${lead} text-mist`}>Choose a meal for your budget. Nothing is sent to us. Saving is optional.</p>
            <div className="flex animate-enter flex-wrap gap-2 [--d:240ms] md:gap-3">
              <a href="#plate" className={buttonClass({ variant: 'volt', size: 'small' })}>
                Choose a meal
              </a>
              <Link href="/nutrition/protein" className={buttonClass({ variant: 'ghost', size: 'small' })}>
                Protein calculator
              </Link>
              <Link href="/nutrition/water" className={buttonClass({ variant: 'ghost', size: 'small' })}>
                Water calculator
              </Link>
              <a href="#guides" className={buttonClass({ variant: 'ghost', size: 'small' })}>
                Guides
              </a>
            </div>
          </div>
          {/* Hidden on phones, where the meal tools come first. Not preloaded, so phones do not download it. */}
          <div className="zoom relative hidden animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:block md:h-[min(420px,calc(100svh-240px))]">
            <Image src="/images/gym-curls.webp" alt="A woman curls a dumbbell in front of a full dumbbell rack" fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          </div>
        </div>
        </div>
      </section>

      <section id="plate" aria-labelledby="plateh" className="scroll-mt-16 bg-mist">
        <div className="wrap flex flex-col gap-5 py-8 md:py-16">
          <div className="flex flex-col gap-2">
            <p lang="hi-Latn" className={eyebrow}>
              Aaj kya khaun?
            </p>
            <h2 id="plateh" className={h2}>
              Choose a meal
            </h2>
          </div>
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
