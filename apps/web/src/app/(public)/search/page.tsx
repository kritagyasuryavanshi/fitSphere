import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { authorNames, humanise, levelLabel } from '@/lib/content';
import { db } from '@/lib/db';
import { bodyMuscles, exercises, filterExercises, searchWords, suggestQuery } from '@/lib/exercises';

// noindex: Google asks sites to keep their own search results out of its index.
export const metadata: Metadata = { title: 'Search · FitSphere', robots: { index: false } };

const types = [
  { id: 'all', label: 'All' },
  { id: 'skill', label: 'Lessons' },
  { id: 'drill', label: 'Drills' },
  { id: 'exercise', label: 'Exercises' },
] as const;

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 200) ?? '';
}

async function Results({ searchParams }: PageProps<'/search'>) {
  const params = await searchParams;
  const q = one(params.q);
  const type = types.some((t) => t.id === one(params.type)) ? one(params.type) : 'all';
  if (!q) return <p className="m-0 mt-8 text-[16px] text-muted">Type a skill, drill or exercise, like jab or squat.</p>;

  const supabase = db();
  const lessons = async (text: string) => {
    const { data, error } = await supabase.rpc('search_content', { q: text });
    if (error) throw error;
    return data;
  };
  // Lessons must match every word, so "chest workout" searches for "chest". A search such as "muscles" has only words
  // like "workout": it searches lessons as typed, and offers the muscles instead of every exercise.
  const words = searchWords(q).join(' ');
  let data = await lessons(words || q);
  // The exercise list counts as exercises, so it belongs to All and Exercises.
  let found = words ? filterExercises(exercises(), { q: words }) : [];
  // Only a search that found nothing anywhere gets its spelling fixed.
  const fixed = words && !data.length && !found.length ? suggestQuery(exercises(), words) : null;
  if (fixed) {
    data = await lessons(fixed);
    found = filterExercises(exercises(), { q: fixed });
  }
  const names = await authorNames(data.map((r) => r.author_id));
  const shown = type === 'all' ? data : data.filter((r) => r.kind === type);
  const listed = (t: string) => (t === 'all' || t === 'exercise' ? found : []);
  const reference = listed(type);
  const total = shown.length + reference.length;
  const href = (t: string) => `/search?${new URLSearchParams(t === 'all' ? { q } : { q, type: t })}`;

  return (
    <>
      <nav aria-label="Result types" className="mt-6 flex flex-wrap gap-2">
        {types.map((t) => {
          const count = (t.id === 'all' ? data.length : data.filter((r) => r.kind === t.id).length) + listed(t.id).length;
          const current = t.id === type;
          return (
            <Link
              key={t.id}
              href={href(t.id)}
              aria-current={current ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-5 text-[16px] font-medium ${current ? 'bg-ink text-paper' : 'border border-line-strong'}`}
            >
              {t.label} <span className={current ? 'text-faint' : 'text-muted'}>{count}</span>
            </Link>
          );
        })}
      </nav>
      <p className="m-0 mt-6 text-[16px] font-medium" role="status">
        {total} {total === 1 ? 'result' : 'results'} for “{fixed ?? q}”
      </p>
      {fixed ? <p className="m-0 mt-1 text-[15px] text-muted">Nothing matched “{q}”, so this shows “{fixed}”.</p> : null}
      {!words || !total ? (
        <section aria-labelledby="muscles" className="mt-6">
          <h2 id="muscles" className="m-0 text-[20px] font-medium">
            Exercises by muscle
          </h2>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
            {bodyMuscles.map(({ muscle, label }) => (
              <li key={muscle}>
                <Link href={`/exercises?${new URLSearchParams({ muscle })}`} className="inline-flex min-h-11 items-center rounded-pill border border-line-strong px-4 text-[15px] font-medium">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/exercises/body" className="mt-3 inline-flex min-h-11 items-center text-[16px] font-semibold underline underline-offset-4">
            Pick a muscle on the 3D body
          </Link>
        </section>
      ) : null}
      <ul aria-label="Results" className="m-0 mt-2 flex list-none flex-col p-0">
        {shown.map((r) => {
          const what = r.kind === 'skill' ? 'Skill lesson' : humanise(r.kind);
          const meta = [levelLabel(r.category_id, r.level), r.duration_min ? `${r.duration_min} min` : null, r.author_id ? names.get(r.author_id) : null].filter(Boolean).join(' · ');
          return (
            <li key={r.slug} className="border-b border-line">
              <Link href={`/learn/${r.category_id}/${r.slug}`} className="flex flex-col gap-1 py-4">
                <span className="text-[13px] font-semibold text-muted">
                  {what}
                  {r.supports[0] ? ` · Builds ${humanise(r.supports[0]).toLowerCase()}` : ''} ·{' '}
                  <span className={r.is_sample ? 'text-warning' : ''}>{r.is_sample ? 'Sample' : r.author_id ? 'Coach-verified' : 'Reviewed by FitSphere'}</span>
                </span>
                <span className="text-[18px] font-medium">{r.title}</span>
                <span className="text-[15px] text-muted">{meta}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {!total ? <p className="m-0 mt-4 text-[16px] text-muted">Try a shorter word, or browse the library.</p> : null}
      {reference.length ? (
        <section aria-labelledby="reference" className="mt-10">
          <h2 id="reference" className="m-0 text-[20px] font-medium">
            In the exercise list
          </h2>
          <ul className="m-0 mt-2 flex list-none flex-col p-0">
            {reference.slice(0, 8).map((e) => (
              <li key={e.slug} className="border-b border-line">
                <Link href={`/exercises/${e.slug}`} className="flex min-h-14 flex-col justify-center gap-1 py-3">
                  <span className="text-[18px] font-medium">{e.name}</span>
                  <span className="text-[15px] text-muted">{[humanise(e.level), humanise(e.equipment)].join(' · ')}</span>
                </Link>
              </li>
            ))}
          </ul>
          {reference.length > 8 ? (
            <Link href={`/exercises?${new URLSearchParams({ q: fixed ?? words })}`} className="mt-4 inline-flex min-h-11 items-center text-[16px] font-semibold underline underline-offset-4">
              See all {reference.length} exercises
            </Link>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

async function SearchBox({ searchParams }: PageProps<'/search'>) {
  const q = one((await searchParams).q);
  return (
    <form method="get" role="search" className="mt-6 flex gap-2">
      <label htmlFor="q" className="sr-only">
        Search lessons, drills and exercises
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        maxLength={200}
        placeholder="Search lessons, drills and exercises"
        className="min-h-12 min-w-0 flex-1 rounded-pill border border-line-strong px-5 text-[16px]"
      />
      <button type="submit" className="min-h-12 rounded-pill bg-ink px-6 text-[16px] font-medium text-paper">
        Search
      </button>
    </form>
  );
}

export default function SearchPage(props: PageProps<'/search'>) {
  return (
    <main className="mx-auto w-full max-w-[900px] px-4 pb-20 pt-8 md:px-10">
      <h1 className="m-0 font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[84px]">Search</h1>
      <Suspense fallback={null}>
        <SearchBox {...props} />
        <Results {...props} />
      </Suspense>
    </main>
  );
}
