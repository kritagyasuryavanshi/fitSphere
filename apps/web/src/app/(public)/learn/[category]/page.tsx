import { Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { facetKeys, facetsFor, humanise, itemNoun, type FacetKey, type Filters, legendFor, levelLabel, libraryItems, type LibraryItem, matches, parseFilters, valuesOf } from '@/lib/content';
import { LessonPicture } from '@/components/lesson-picture';
import { MuscleKey } from '@/components/muscle-map';
import { db } from '@/lib/db';
import { FilterForm } from './filter-form';
import { prerequisiteLinks, SkillPath } from './skill-path';

async function liveCategory(id: string) {
  const supabase = db();
  const { data } = await supabase.from('categories').select('id, name, is_live').order('sort');
  const all = data ?? [];
  const current = all.find((c) => c.id === id && c.is_live);
  return current ? { current, all } : null;
}

export async function generateMetadata({ params }: PageProps<'/learn/[category]'>): Promise<Metadata> {
  const found = await liveCategory((await params).category);
  if (!found) return { title: 'Not found · FitSphere' };
  const name = found.current.name;
  return { title: `${name} lessons for beginners · FitSphere`, description: `Free ${name} lessons: how to do each move, common mistakes and safety notes. Filter by level and equipment.` };
}

type Option = { value: string; label: string; count: number };

/** The values a filter offers, with real counts, in first-seen order. A filter with one value is left out. */
function options(category: string, items: LibraryItem[], key: FacetKey, disciplineNames: Map<string, string>): Option[] {
  const counts = new Map<string, number>();
  for (const item of items) for (const v of valuesOf(item, key)) counts.set(v, (counts.get(v) ?? 0) + 1);
  const label = (v: string) => (key === 'discipline' ? (disciplineNames.get(v) ?? humanise(v)) : key === 'level' ? levelLabel(category, v) : humanise(v));
  const list = [...counts].map(([value, count]) => ({ value, label: label(value), count }));
  return list.length > 1 ? list : [];
}

function hrefWithout(category: string, filters: Filters, key: FacetKey, value: string) {
  const q = new URLSearchParams();
  for (const k of facetKeys) for (const v of filters[k] ?? []) if (!(k === key && v === value)) q.append(k, v);
  const s = q.toString();
  return `/learn/${category}${s ? `?${s}` : ''}`;
}

function Facets({ category, items, filters, names }: { category: string; items: LibraryItem[]; filters: Filters; names: Map<string, string> }) {
  return (
    <FilterForm>
      {facetsFor(category).map((key) => {
        const list = options(category, items, key, names);
        if (!list.length) return null;
        return (
          <fieldset key={key} className="m-0 border-0 border-b border-line p-0 py-5 first:pt-0">
            <legend className="float-left w-full pb-3 text-[16px] font-medium">{legendFor(category, key)}</legend>
            {list.map((o) => (
              <label key={o.value} className="clear-left flex min-h-11 items-center gap-2.5 text-[15px]">
                <input type="checkbox" name={key} value={o.value} defaultChecked={filters[key]?.includes(o.value)} className="size-[18px] accent-ink" />
                {o.label}
                <span className="text-muted">({o.count})</span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </FilterForm>
  );
}

function Tile({ category, item }: { category: string; item: LibraryItem }) {
  const meta = [levelLabel(category, item.level), item.durationMin ? `${item.durationMin} min` : null, item.authorName].filter(Boolean).join(' · ');
  const tag = category === 'gym' ? item.muscles[0] : item.supports[0] ? humanise(item.supports[0]) : null;
  return (
    <Link href={`/learn/${category}/${item.slug}`} className="group flex flex-col gap-1">
      <LessonPicture category={category} item={item} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" />
      {tag ? <span className="mt-2.5 text-[13px] font-semibold">{tag}</span> : null}
      {/* Every sample carries its own badge. A card with no coach author was written by FitSphere, so it never says Coach-verified (decision D1). */}
      {item.isSample ? <span className={tag ? '' : 'mt-2.5'}><Tag variant="warning">Sample lesson</Tag></span> : <span className={`${tag ? '' : 'mt-2.5 '}text-[13px] font-semibold text-muted`}>{item.authorName ? 'Coach-verified' : 'Reviewed by FitSphere'}</span>}
      <span className="text-[16px] font-medium">{item.title}</span>
      <span className="text-[15px] text-muted">{meta}</span>
    </Link>
  );
}

async function Library({ params, searchParams }: PageProps<'/learn/[category]'>) {
  const { category } = await params;
  const found = await liveCategory(category);
  if (!found) notFound();
  const filters = parseFilters(await searchParams);
  const supabase = db();
  const [items, { data: disciplines }, links] = await Promise.all([libraryItems(category), supabase.from('disciplines').select('slug, name').eq('category_id', category), prerequisiteLinks()]);
  const names = new Map((disciplines ?? []).map((d) => [d.slug, d.name]));
  const shown = items.filter((item) => matches(item, filters));
  const coaches = new Set(shown.map((i) => i.authorName).filter(Boolean)).size;
  const chosen = facetKeys.flatMap((key) => (filters[key] ?? []).map((value) => ({ key, value })));
  const noun = itemNoun(category, shown.length);

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-8 md:px-10 xl:px-20">
      <nav aria-label="Sports" className="flex flex-wrap gap-2">
        {found.all.map((c) =>
          c.is_live ? (
            <Link
              key={c.id}
              href={`/learn/${c.id}`}
              aria-current={c.id === category ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center rounded-pill px-5 text-[16px] font-medium ${c.id === category ? 'bg-ink text-paper' : 'border border-line-strong'}`}
            >
              {c.name}
            </Link>
          ) : (
            // Desktop only: on a phone a sport that is not live yet costs a whole row (decision-multi-sport keeps it on desktop).
            <span key={c.id} className="hidden min-h-11 items-center rounded-pill border border-dashed md:inline-flex border-line-strong px-5 text-[16px] font-medium text-muted">
              {c.name}, coming later
            </span>
          ),
        )}
      </nav>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <h1 className="m-0 font-display text-[52px] md:text-[80px] font-normal uppercase leading-[0.85]">{found.current.name}</h1>
        <p className="m-0 text-[16px] font-medium text-muted">
          {shown.length} {noun} shown{coaches ? ` · ${coaches} ${coaches === 1 ? 'coach' : 'coaches'}` : ''}
        </p>
      </div>
      {shown.some((i) => i.isSample) ? (
        <p className="mt-4 mb-0 flex flex-wrap items-center gap-2 text-[14px] text-muted">
          <Tag variant="warning">Sample, awaiting a coach</Tag>
          {shown.every((i) => i.isSample) ? `All ${shown.length} ${noun} here are` : 'Tiles marked Sample lesson are'} placeholders until a coach replaces them. The AI guide never cites them.
        </p>
      ) : null}

      {/* Rendered with the page, so the list below never moves when the path arrives (M6-05). */}
      <SkillPath category={category} categoryName={found.current.name} items={items} links={links} />

      <div className="mt-10 flex flex-col gap-10 md:flex-row md:items-start">
        <details className="border-y border-line py-3 md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[16px] font-medium [&::-webkit-details-marker]:hidden">
            Filters{chosen.length ? ` (${chosen.length})` : ''}
            <span aria-hidden="true" className="text-[18px] transition-transform [details[open]_&]:rotate-180">⌄</span>
          </summary>
          <div className="pt-4">
            <Facets category={category} items={items} filters={filters} names={names} />
          </div>
        </details>
        <aside aria-label="Filters" className="hidden w-[240px] shrink-0 md:block">
          <Facets category={category} items={items} filters={filters} names={names} />
        </aside>

        <section aria-label={`${found.current.name} ${itemNoun(category, 2)}`} className="min-w-0 flex-1">
          {chosen.length ? (
            <ul className="m-0 mb-4 flex list-none flex-wrap gap-2 p-0">
              {chosen.map(({ key, value }) => (
                <li key={`${key}-${value}`}>
                  <Link href={hrefWithout(category, filters, key, value)} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-line-strong px-3.5 text-[14px] font-medium">
                    {key === 'discipline' ? (names.get(value) ?? humanise(value)) : key === 'level' ? levelLabel(category, value) : humanise(value)}
                    <span className="sr-only">Remove filter</span>
                    <span aria-hidden="true">×</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`/learn/${category}`} className="inline-flex min-h-11 items-center px-2 text-[14px] font-medium underline underline-offset-4">
                  Clear all
                </Link>
              </li>
            </ul>
          ) : null}
          {shown.length ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              {shown.some((i) => !i.videoId && i.worked.length) ? <MuscleKey /> : <span />}
              <Link href="/start" className="text-[15px] font-medium underline underline-offset-4">
                New here? Start a free plan
              </Link>
            </div>
          ) : null}
          {shown.length ? (
            <div className="grid grid-cols-2 gap-x-2 gap-y-8 lg:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
              {shown.map((item) => (
                <Tile key={item.slug} category={category} item={item} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 bg-mist p-8 rounded-card">
              <p className="m-0 text-[18px] font-medium">No {itemNoun(category, 2)} match these filters.</p>
              <Link href={`/learn/${category}`} className="text-[16px] font-medium underline underline-offset-4">
                Clear all filters
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// A full-screen placeholder, so the footer starts below the fold and does not jump when the page arrives (M6-05).
export default function LibraryPage(props: PageProps<'/learn/[category]'>) {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen w-full max-w-[1440px]" />}>
      <Library {...props} />
    </Suspense>
  );
}
