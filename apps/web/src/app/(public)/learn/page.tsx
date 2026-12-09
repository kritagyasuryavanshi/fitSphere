import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import Link from 'next/link';
import { eyebrow, h2 } from '@/components/type';

// Each sport gets its own panel, in the home page's order: ink, volt, mist.
const tones = [
  { panel: 'bg-ink text-paper', line: 'border-ink-soft', muted: 'text-faint', soft: 'text-mist', link: 'text-paper hover:text-volt' },
  { panel: 'bg-volt text-ink', line: 'border-ink/15', muted: 'text-ink-soft', soft: 'text-ink', link: 'text-ink hover:text-ink' },
  { panel: 'bg-mist text-ink', line: 'border-line-strong', muted: 'text-muted', soft: 'text-ink-soft', link: 'text-ink hover:text-ink' },
];
import { itemNoun, levelLabel, libraryItems, type LibraryItem } from '@/lib/content';
import { db } from '@/lib/db';
import { exercises } from '@/lib/exercises';

export const metadata: Metadata = { title: 'Learn · FitSphere', description: 'Every lesson in boxing, strength and conditioning, and the gym, on one page.' };

// The Learn hub is the catalogue: every lesson of every live sport, grouped by topic. The home page sells the paths;
// this page lists what is in them, so someone can find a lesson in one scan. Lesson emails fall back here.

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
      <nav aria-label="Sports" className="flex flex-wrap gap-2">
        {live.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="inline-flex min-h-11 items-center rounded-pill border border-line-strong px-5 text-[16px] font-medium transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-paper">
            {c.name}
          </a>
        ))}
        <a href="#reference" className="inline-flex min-h-11 items-center rounded-pill border border-line-strong px-5 text-[16px] font-medium transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-paper">
          Exercises and nutrition
        </a>
      </nav>

      {live.map((c, n) => {
        const items = libraries[n]!;
        const t = tones[n % tones.length]!;
        return (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className={`flex scroll-mt-24 flex-col gap-8 rounded-panel px-6 py-10 md:px-12 md:py-12 ${t.panel}`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-3">
                <p className={n === 1 ? eyebrow.replace('after:bg-volt', 'after:bg-ink') : eyebrow}>
                  {items.length} {itemNoun(c.id, items.length)}
                </p>
                <h2 id={`${c.id}-title`} className={h2}>
                  {c.name}
                </h2>
                <p className={`m-0 max-w-[60ch] text-[16px] ${t.soft}`}>{c.tagline}</p>
              </div>
              <Link href={`/learn/${c.id}`} className={`draw pb-0.5 text-[16px] font-semibold ${t.link}`}>
                All {items.length} {itemNoun(c.id, items.length)}, with filters
              </Link>
            </div>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {byDiscipline(items).map(([slug, group]) => (
                <div key={slug} className="flex flex-col gap-2">
                  <h3 className={`m-0 text-[13px] font-semibold uppercase tracking-[0.12em] ${t.muted}`}>{names.get(`${c.id}/${slug}`) ?? slug}</h3>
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
          </section>
        );
      })}
      {planned.length ? <p className="m-0 text-[15px] text-muted">Coming later: {planned.join(', ')}.</p> : null}
    </>
  );
}

export default function LearnPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-20 pt-10 md:px-10 xl:px-20 md:pt-14">
      <div className="flex flex-col gap-4 pb-2">
        <p className={`${eyebrow} animate-enter`}>The library</p>
        <h1 className="m-0 animate-enter font-display [--d:80ms] text-[clamp(56px,9vw,140px)] font-normal uppercase leading-[0.85]">Learn</h1>
        <p className="m-0 max-w-[60ch] text-[18px] leading-[1.5] text-ink-soft">Every lesson on one page. Each one has steps, common mistakes and safety notes.</p>
      </div>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Catalogue />
      </Suspense>
      <section id="reference" aria-labelledby="reference-title" className="flex scroll-mt-24 flex-col gap-6 pt-10">
        <h2 id="reference-title" className={h2}>
          Exercises and nutrition
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/exercises" className="lift flex flex-col gap-2 rounded-card border border-line p-6 hover:text-ink md:p-8">
            <span className="font-display text-[32px] uppercase leading-none">Exercise reference</span>
            <span className="text-[16px] text-ink-soft">{exercises().length} exercises with photos and muscles, for looking up one movement. The ones marked Full lesson have a lesson here too.</span>
          </Link>
          <Link href="/nutrition" className="lift flex flex-col gap-2 rounded-card border border-line p-6 hover:text-ink md:p-8">
            <span className="font-display text-[32px] uppercase leading-none">Nutrition and diet</span>
            <span className="text-[16px] text-ink-soft">Guides to eating and drinking for training, with protein and water calculators.</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
