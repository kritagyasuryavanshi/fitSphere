import { buttonClass, Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/app/(public)/learn/[category]/filter-form';
import { humanise } from '@/lib/content';
import { type Exercise, type ExerciseFilter, exercises, filterChoices, filterExercises, hindiFor, lessonFor, mainTargets, muscleLabel, suggestQuery } from '@/lib/exercises';

export const metadata: Metadata = { title: 'Exercise list with steps and muscles worked · FitSphere', description: 'Steps, photos and worked muscles for hundreds of exercises.' };

const PER_PAGE = 48;
const keys = ['muscle', 'equipment', 'level'] as const;

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

function hrefFor(f: ExerciseFilter, page: number) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  if (page > 1) q.set('page', String(page));
  const s = q.toString();
  return `/exercises${s ? `?${s}` : ''}`;
}

function ExerciseTile({ e }: { e: Exercise }) {
  return (
    <Link href={`/exercises/${e.slug}`} className="group flex flex-col gap-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist rounded-card">
        {e.images[0] ? (
          // unoptimized: 875 outside photos would use up the Vercel image quota; they are already small JPEGs.
          <Image src={e.images[0]} alt="" fill unoptimized sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
        ) : (
          <span className="flex h-full items-center justify-center text-[14px] text-muted">No photo</span>
        )}
      </div>
      <span className="mt-2.5 text-[13px] font-semibold">{mainTargets(e)[0] ?? humanise(e.category)}</span>
      <span className="text-[16px] font-medium">{e.name}</span>
      <span className="text-[15px] text-muted">{[humanise(e.level), humanise(e.equipment)].join(' · ')}</span>
      {lessonFor(e.slug) ? <span className="self-start rounded-pill bg-volt px-2.5 py-0.5 text-[13px] font-semibold">Full lesson</span> : null}
    </Link>
  );
}

async function Results({ searchParams }: PageProps<'/exercises'>) {
  const sp = await searchParams;
  const all = exercises();
  const choices = filterChoices(all);
  const f: ExerciseFilter = { q: one(sp.q) };
  // Only known values filter, so a hand-typed URL cannot show an empty page with no way out.
  for (const k of keys) {
    const v = one(sp[k]);
    if (v && choices[k].includes(v)) f[k] = v;
  }
  // A misspelt search that finds nothing at all is fixed; the box shows the spelling that was used.
  const typed = f.q;
  const hindi = typed ? hindiFor(typed) : null;
  const fixed = hindi?.q ?? (typed && !filterExercises(all, { q: typed }).length ? suggestQuery(all, typed) : null);
  if (fixed) f.q = fixed;
  const shown = filterExercises(all, f);
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(one(sp.page))) || 1));
  const slice = shown.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <FilterForm>
        {/* Phone: search on its own row, then the choices two by two. */}
        <div className="grid grid-cols-2 gap-4 md:flex md:flex-wrap md:items-end">
          <label className="col-span-2 flex flex-col gap-1.5 text-[14px] font-medium md:min-w-[220px] md:flex-1">
            Search
            <input type="text" name="q" defaultValue={f.q} placeholder="Squat, curl, dand…" className="min-h-11 rounded-xl border border-line-strong px-3 text-[16px] font-normal" />
          </label>
          {keys.map((k) => (
            <label key={k} className="flex flex-col gap-1.5 text-[14px] font-medium">
              {humanise(k)}
              <select name={k} defaultValue={f[k] ?? ''} className="min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-[16px] font-normal">
                <option value="">Any</option>
                {choices[k].map((v) => (
                  <option key={v} value={v}>
                    {k === 'muscle' ? muscleLabel(v) : humanise(v)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </FilterForm>

      {/* Below the search, so a phone shows the box first. A search or filter goes straight to its results. */}
      {Object.values(f).some(Boolean) ? null : <BodyBanner />}

      <p className="m-0 text-[16px] font-medium text-muted">
        {shown.length} {shown.length === 1 ? 'exercise' : 'exercises'}
        {pages > 1 ? ` · page ${page} of ${pages}` : ''}
        {hindi ? ` · “${typed}” shows “${fixed}”${hindi.close ? ', the closest movement here' : ''}` : fixed ? ` · nothing matched “${typed}”, so this shows “${fixed}”` : ''}
      </p>

      {slice.length ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-x-2 gap-y-8 p-0 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {slice.map((e) => (
            <li key={e.slug}>
              <ExerciseTile e={e} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-1 rounded-card bg-mist p-6 md:p-8">
          <p className="m-0 text-[18px] font-medium">No exercises match.</p>
          <Link href="/exercises/body" className="inline-flex min-h-11 items-center text-[16px] font-medium underline underline-offset-4">
            Find it by muscle on the 3D body
          </Link>
          <Link href="/exercises" className="inline-flex min-h-11 items-center text-[16px] font-medium underline underline-offset-4">
            Clear the search and filters
          </Link>
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex gap-4 text-[16px] font-medium">
          {page > 1 ? <Link href={hrefFor(f, page - 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">Previous</Link> : null}
          {page < pages ? <Link href={hrefFor(f, page + 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">Next</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

function BodyBanner() {
  return (
    // A picture, not the 3 MB model: that loads on its own page.
    <Link href="/exercises/body" className="group relative flex min-h-[220px] items-center overflow-hidden rounded-panel bg-ink text-paper hover:text-paper md:min-h-[300px]">
      <span className="relative z-10 flex w-[58%] flex-col items-start gap-4 p-5 pr-0 md:w-1/2 md:p-10">
        <span className="font-display text-[34px] uppercase leading-[0.94] md:text-[56px]">Tap a muscle, get its exercises</span>
        <span className={`whitespace-nowrap max-md:px-5 ${buttonClass({ variant: 'volt' })}`}>Open the 3D body</span>
      </span>
      <span className="absolute inset-y-0 right-0 w-[44%] overflow-hidden md:w-1/2">
        {/* A phone has room for one figure, a wide screen for front and back. */}
        <span className="absolute -left-10 top-4 aspect-square h-[170%] md:inset-x-0 md:top-3 md:aspect-auto md:h-full">
        <Image src="/images/body-3d.webp" alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
        </span>
      </span>
    </Link>
  );
}

export default function ExercisesPage(props: PageProps<'/exercises'>) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-20 pt-8 md:px-10 xl:px-20">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-display text-[52px] md:text-[80px] font-normal uppercase leading-[0.85]">Exercises</h1>
        <p className="m-0 flex max-w-[70ch] flex-wrap items-center gap-2 text-[16px] leading-[1.5] text-ink-soft">
          <Tag variant="outline">Reference</Tag>
          Steps, photos and worked muscles, nearly all from a public exercise database. A FitSphere coach has not checked these; the coach-checked lessons are in Learn.
        </p>
      </div>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Results {...props} />
      </Suspense>
    </main>
  );
}
