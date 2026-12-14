import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense, type CSSProperties } from 'react';
import { MomentLoader } from '@/components/moment-loader';
import { eyebrow, h2, lead } from '@/components/type';
import { db } from '@/lib/db';
import { NutritionDisclaimer } from './disclaimer';

export const metadata: Metadata = {
  title: 'Nutrition for boxing and gym training · FitSphere',
  description: 'Simple guides to eating and drinking for training, with protein and water calculators. No meal plans, no counting.',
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

const tools: [string, string, string][] = [
  ['/nutrition/protein', 'Protein calculator', 'Your daily protein range and how much to eat at each meal.'],
  ['/nutrition/water', 'Water calculator', 'How much to drink each day, before training, and after it.'],
];

// The kit tokens the letters-assemble moment's CSS reads, mapped to FitSphere's.
const statementVars = { '--display-weight': '400', '--ink': 'var(--color-ink)', '--muted': 'var(--color-ink-soft)', '--t-lead': '18px', '--s-6': '24px' } as CSSProperties;
const screen = 'flex min-h-svh flex-col justify-center py-16 md:py-20 lg:min-h-screen';
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

export default function NutritionPage() {
  return (
    <main>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex min-h-[calc(100svh-65px)] flex-col justify-center py-12 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-6 md:col-span-7">
            <p className={`${eyebrow} animate-enter text-mist`}>2 calculators · nothing saved or sent</p>
            <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">
              Nutrition for <span className="text-volt">boxing and gym training.</span>
            </h1>
            <p className={`${lead} animate-enter text-mist [--d:160ms]`}>Eat and drink to train well. Short guides and two calculators that run on your phone.</p>
            <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
              <Link href="/nutrition/protein" className={buttonClass({ variant: 'volt' })}>
                Work out your protein
              </Link>
              <a href="#guides" className={buttonClass({ variant: 'light' })}>
                Read the guides
              </a>
            </div>
          </div>
          <div className="zoom relative aspect-[2/1] animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:aspect-auto md:h-[min(600px,calc(100svh-240px))]">
            <Image src="/images/gym-curls.webp" alt="A woman curls a dumbbell in front of a full dumbbell rack" fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          </div>
        </div>
        </div>
      </section>

      <section aria-labelledby="tools" className="bg-mist">
        <div className={`wrap ${screen} ${split} lg:content-center`}>
          <div className="flex flex-col gap-6 md:col-span-7">
            <p className={eyebrow}>Calculators</p>
            <h2 id="tools" className={h2}>
              Protein and water calculators
            </h2>
            <p className={`${lead} text-ink-soft`}>Enter your weight and how you train. The answer stays on your phone.</p>
            <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
              {tools.map(([href, title, text]) => (
                <li key={href}>
                  <Link href={href} className="lift flex h-full min-h-[180px] flex-col justify-between gap-6 rounded-panel bg-ink p-6 text-paper hover:text-paper">
                    <span className="font-display text-[34px] uppercase leading-none">{title}</span>
                    <span className="text-[16px] text-mist">{text}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <NutritionDisclaimer className="" />
          </div>
          <div className="zoom relative aspect-[4/3] overflow-hidden rounded-panel md:col-span-5 md:aspect-auto md:h-[min(640px,calc(100vh-160px))]">
            <Image src="/images/squat-bw.jpg" alt="An athlete holding a deep barbell squat" fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          </div>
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
        {/* The dealt moment, letters-assemble, mounts after this section hydrates. */}
        <MomentLoader />
      </section>
    </main>
  );
}
