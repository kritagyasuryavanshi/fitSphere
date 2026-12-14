import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { MomentLoader } from '@/components/moment-loader';
import { eyebrow, h2 } from '@/components/type';

// Each sport gets its own panel, in the home page's order: ink, volt, mist.
const tones = [
  { panel: 'bg-ink text-paper', photo: '/images/gloves-red.jpg', line: 'border-ink-soft', muted: 'text-faint', soft: 'text-mist', link: 'text-paper hover:text-volt' },
  { panel: 'bg-volt text-ink', photo: '/images/squat-bw.jpg', line: 'border-ink/15', muted: 'text-ink-soft', soft: 'text-ink', link: 'text-ink hover:text-ink' },
  { panel: 'bg-mist text-ink', photo: '/images/gym-curls.webp', line: 'border-line-strong', muted: 'text-muted', soft: 'text-ink-soft', link: 'text-ink hover:text-ink' },
];
import { itemNoun, levelLabel, libraryItems, type LibraryItem } from '@/lib/content';
import { db } from '@/lib/db';
import { exercises } from '@/lib/exercises';

export const metadata: Metadata = { title: 'Boxing, strength and gym lessons · FitSphere', description: 'Every lesson in boxing, strength and conditioning, and the gym, on one page.' };

// The Learn hub is the catalogue: every lesson of every live sport, grouped by topic. The home page sells the paths;
// this page lists what is in them, so someone can find a lesson in one scan. Lesson emails fall back here.

/** Items grouped by discipline, in library order (libraryItems already sorts by discipline, then level). */
function byDiscipline(items: LibraryItem[]) {
  const groups = new Map<string, LibraryItem[]>();
  for (const i of items) groups.set(i.discipline, [...(groups.get(i.discipline) ?? []), i]);
  return [...groups];
}

// One screen is the window less the 65px sticky header; splits sit on the 12-column grid (taste-skill SR-2, SR-8).
const screen = 'flex flex-col justify-center py-16 md:py-20 lg:min-h-screen';
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

async function Catalogue() {
  await connection();
  const supabase = db();
  const [{ data: cats, error }, { data: disciplines }] = await Promise.all([supabase.from('categories').select('id, name, tagline, is_live').order('sort'), supabase.from('disciplines').select('slug, name, category_id')]);
  if (error) throw error;
  const live = cats.filter((c) => c.is_live);
  const libraries = await Promise.all(live.map((c) => libraryItems(c.id)));
  const names = new Map((disciplines ?? []).map((d) => [`${d.category_id}/${d.slug}`, d.name]));
  const planned = cats.filter((c) => !c.is_live).map((c) => c.name);

  return (
    <>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex min-h-[calc(100svh-65px)] flex-col justify-center py-12 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-6 md:col-span-7">
            <p className={`${eyebrow} animate-enter text-mist`}>₹0 to read · the library</p>
            <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">Boxing, strength and gym lessons</h1>
            <p className="m-0 max-w-[60ch] animate-enter text-[18px] leading-[1.5] text-mist [--d:160ms]">Every lesson on one page. Each one has steps, common mistakes and safety notes.</p>
            {/* The dealt moment: the real counts roll once as they come on screen. */}
            <div data-moment="counter-rolls" className="grid animate-enter grid-cols-2 gap-x-6 gap-y-4 [--d:200ms] sm:grid-cols-4">
              {live.map((c, n) => (
                <a key={c.id} href={`#${c.id}`} className="flex flex-col gap-1 border-t border-ink-soft pt-3 text-paper hover:text-volt">
                  <span data-count className="font-display text-[40px] leading-none tabular-nums">
                    {libraries[n]!.length}
                  </span>
                  <span className="text-[14px] text-mist">
                    {c.name} {itemNoun(c.id, libraries[n]!.length)}
                  </span>
                </a>
              ))}
            </div>
            <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
              <Link href="/start" className={buttonClass({ variant: 'volt' })}>
                Start training free
              </Link>
              <a href="#reference" className={buttonClass({ variant: 'ghost' })}>
                Find an exercise
              </a>
            </div>
            {planned.length ? <p className="m-0 text-[14px] text-mist">Coming later: {planned.join(', ')}.</p> : null}
          </div>
          <div className="zoom relative aspect-[16/10] animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:aspect-auto md:h-[min(720px,calc(100svh-176px))]">
            <Image src="/images/gloves-black.jpg" alt="" fill priority sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
        </div>
        </div>
        <MomentLoader />
      </section>

      {live.map((c, n) => {
        const items = libraries[n]!;
        const t = tones[n % tones.length]!;
        return (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className={`scroll-mt-16 ${t.panel}`}>
            <div className={`wrap ${screen} ${split} lg:content-center`}>
              <div className="flex flex-col gap-8 md:col-span-7">
                <div className="flex flex-col gap-3">
                  <p className={n === 1 ? eyebrow.replace('after:bg-volt', 'after:bg-ink') : eyebrow}>
                    {items.length} {itemNoun(c.id, items.length)}
                  </p>
                  <h2 id={`${c.id}-title`} className={h2}>
                    {c.name}
                  </h2>
                  <p className={`m-0 max-w-[60ch] text-[16px] ${t.soft}`}>{c.tagline}</p>
                  <Link href={`/learn/${c.id}`} className={`draw self-start pb-0.5 text-[16px] font-semibold ${t.link}`}>
                    All {items.length} {itemNoun(c.id, items.length)}, with filters
                  </Link>
                </div>
                <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {byDiscipline(items).map(([slug, group]) => (
                    <div key={slug} className="flex flex-col gap-2">
                      <p className={`m-0 text-[13px] font-semibold uppercase tracking-[0.12em] ${t.muted}`}>{names.get(`${c.id}/${slug}`) ?? slug}</p>
                      <ul className="m-0 flex list-none flex-col p-0">
                        {group.map((i) => (
                          <li key={i.slug} className={`border-b last:border-0 ${t.line}`}>
                            <Link href={`/learn/${c.id}/${i.slug}`} className={`group flex min-h-11 items-center justify-between gap-3 py-1.5 ${t.link}`}>
                              <span className="text-[16px] font-medium transition-transform duration-200 ease-out group-hover:translate-x-1">{i.title}</span>
                              <span className={`flex-none text-[13px] ${t.muted}`}>{levelLabel(c.id, i.level)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
              <div className="zoom relative hidden aspect-[3/4] overflow-hidden rounded-panel md:col-span-5 md:block">
                <Image src={t.photo} alt="" fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

export default function LearnPage() {
  return (
    <main>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Catalogue />
      </Suspense>
      <section id="reference" aria-labelledby="reference-title" className="scroll-mt-16">
        <div className={`wrap ${screen} gap-10`}>
          <div className="flex flex-col gap-4">
            <p className={eyebrow}>Look something up</p>
            <h2 id="reference-title" className={h2}>
              Exercises and nutrition
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Link href="/exercises" className="lift group flex flex-col overflow-hidden rounded-panel border border-line hover:text-ink">
              <span className="zoom relative block aspect-[16/9] bg-ink">
                <Image src="/images/app/progress.jpg" alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_75%]" />
              </span>
              <span className="flex flex-col gap-2 p-6 md:p-8">
                <span className="font-display text-[32px] uppercase leading-none">Exercise reference</span>
                <span className="text-[16px] text-ink-soft">{exercises().length} exercises with photos and muscles, for looking up one movement. The ones marked Full lesson have a lesson here too.</span>
              </span>
            </Link>
            <Link href="/nutrition" className="lift group flex flex-col overflow-hidden rounded-panel border border-line hover:text-ink">
              <span className="zoom relative block aspect-[16/9] bg-ink">
                <Image src="/images/heavybag.jpg" alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_30%]" />
              </span>
              <span className="flex flex-col gap-2 p-6 md:p-8">
                <span className="font-display text-[32px] uppercase leading-none">Nutrition and diet</span>
                <span className="text-[16px] text-ink-soft">Guides to eating and drinking for training, with protein and water calculators.</span>
              </span>
            </Link>
          </div>
          <Link href="/start" className={`${buttonClass({ variant: 'volt' })} self-start`}>
            Start training free
          </Link>
        </div>
      </section>
    </main>
  );
}
