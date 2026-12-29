import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { MuscleThumb } from '@/components/muscle-map';
import { eyebrow, h2 } from '@/components/type';
import { itemNoun, levelLabel, libraryItems, type LibraryItem } from '@/lib/content';
import { db } from '@/lib/db';
import { exercises, filterChoices, muscleGroups } from '@/lib/exercises';
import { Explore } from './explore';
import { muscleOptions } from './movements';

export const metadata: Metadata = { title: 'Boxing, strength and gym lessons · FitSphere', description: 'Every lesson in boxing, strength and conditioning, and the gym, on one page.' };

// Learn opens with Explore (short demos, search and the muscle map), which needs no data. The catalogue streams in
// below it: every lesson of every live sport, grouped by topic. Lesson emails fall back here.

// Each sport gets its own panel, in the home page's order: ink, volt, mist.
const tones = [
  { panel: 'bg-ink text-paper', photo: '/images/gloves-red.jpg', line: 'border-ink-soft', muted: 'text-faint', soft: 'text-mist', link: 'text-paper hover:text-volt' },
  { panel: 'bg-volt text-ink', photo: '/images/squat-bw.jpg', line: 'border-ink/15', muted: 'text-ink-soft', soft: 'text-ink', link: 'text-ink hover:text-ink' },
  { panel: 'bg-mist text-ink', photo: '/images/gym-curls.webp', line: 'border-line-strong', muted: 'text-muted', soft: 'text-ink-soft', link: 'text-ink hover:text-ink' },
];

const cardMuscles = [
  { id: 'chest', primary: true },
  { id: 'quads', primary: false },
  { id: 'lats', primary: true },
  { id: 'glutes', primary: false },
];

const quick = 'inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 rounded-[1.375rem] border border-line-strong px-4 py-1 text-[0.9375rem] font-semibold text-ink hover:border-ink hover:text-ink';

/** Items grouped by discipline, in library order (libraryItems already sorts by discipline, then level). */
function byDiscipline(items: LibraryItem[]) {
  const groups = new Map<string, LibraryItem[]>();
  for (const i of items) groups.set(i.discipline, [...(groups.get(i.discipline) ?? []), i]);
  return [...groups];
}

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
      <div className="wrap flex flex-col gap-3 pb-10">
        <nav aria-label="Lessons and reference" className="flex flex-wrap gap-2">
          {live.map((c, n) => (
            <a key={c.id} href={`#${c.id}`} className={quick}>
              {c.name}
              <span className="font-normal tabular-nums text-muted">
                {libraries[n]!.length} {itemNoun(c.id, libraries[n]!.length)}
              </span>
            </a>
          ))}
          <Link href="/exercises" className={quick}>
            Exercise reference
          </Link>
          <Link href="/nutrition" className={quick}>
            Nutrition
          </Link>
          <Link href="/start" className={quick}>
            Start training free
          </Link>
        </nav>
        {planned.length ? <p className="m-0 text-[0.875rem] text-muted">Coming later: {planned.join(', ')}.</p> : null}
      </div>

      {live.map((c, n) => {
        const items = libraries[n]!;
        const t = tones[n % tones.length]!;
        return (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className={`scroll-mt-16 ${t.panel}`}>
            <div className="wrap grid grid-cols-1 items-start gap-x-6 gap-y-8 py-10 md:grid-cols-12 md:py-14">
              <div className="flex flex-col gap-7 md:col-span-8">
                <div className="flex flex-col gap-3">
                  <h2 id={`${c.id}-title`} className={h2}>
                    {c.name}
                  </h2>
                  <p className={`m-0 max-w-[60ch] text-[1rem] ${t.soft}`}>{c.tagline}</p>
                  <Link href={`/learn/${c.id}`} className={`inline-flex min-h-11 items-center self-start text-[1rem] font-semibold underline underline-offset-4 ${t.link}`}>
                    All {items.length} {itemNoun(c.id, items.length)}, with filters
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                  {byDiscipline(items).map(([slug, group]) => (
                    <div key={slug} className="flex flex-col gap-2">
                      <p className={`m-0 text-[0.8125rem] font-semibold uppercase tracking-[0.12em] ${t.muted}`}>{names.get(`${c.id}/${slug}`) ?? slug}</p>
                      <ul className="m-0 flex list-none flex-col p-0">
                        {group.map((i) => (
                          <li key={i.slug} className={`border-b last:border-0 ${t.line}`}>
                            <Link href={`/learn/${c.id}/${i.slug}`} className={`group flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-1.5 ${t.link}`}>
                              <span className="max-w-full flex-1 break-words text-[1rem] font-medium transition-transform duration-200 ease-out group-hover:translate-x-1">{i.title}</span>
                              <span className={`max-w-full text-[0.8125rem] ${t.muted}`}>{levelLabel(c.id, i.level)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
              <div className="zoom relative hidden aspect-[3/4] overflow-hidden rounded-panel md:col-span-4 md:block">
                <Image src={t.photo} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

export default function LearnPage() {
  const all = exercises();
  return (
    <main>
      <Explore muscles={muscleOptions(muscleGroups(all), filterChoices(all).muscle)} />
      <Suspense fallback={<div className="min-h-screen" />}>
        <Catalogue />
      </Suspense>
      <section id="reference" aria-labelledby="reference-title" className="scroll-mt-16">
        <div className="wrap flex flex-col gap-8 py-10 md:py-14">
          <div className="flex flex-col gap-3">
            <p className={eyebrow}>Look something up</p>
            <h2 id="reference-title" className={h2}>
              Exercises and nutrition
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Link href="/exercises" className="lift group flex flex-col overflow-hidden rounded-panel border border-line hover:text-ink">
              <div className="relative aspect-[16/9] bg-mist">
                <div className="absolute inset-0">
                  <MuscleThumb muscles={cardMuscles} />
                </div>
              </div>
              <div className="flex flex-col gap-2 p-6">
                <span className="font-display text-[2rem] uppercase leading-none">Exercise reference</span>
                <span className="text-[1rem] text-ink-soft">{exercises().length} exercises with steps and muscles, for looking up one movement. The ones marked Full lesson have a lesson here too.</span>
              </div>
            </Link>
            <Link href="/nutrition" className="lift group flex flex-col overflow-hidden rounded-panel border border-line hover:text-ink">
              <div className="zoom relative aspect-[16/9] bg-ink">
                <Image src="/images/heavybag.jpg" alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_30%]" />
              </div>
              <div className="flex flex-col gap-2 p-6">
                <span className="font-display text-[2rem] uppercase leading-none">Nutrition and diet</span>
                <span className="text-[1rem] text-ink-soft">Guides to eating and drinking for training, with protein and water calculators.</span>
              </div>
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
