import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import Link from 'next/link';
import { prerequisiteLinks } from '@/app/(public)/learn/[category]/skill-path';
import { LessonPicture } from '@/components/lesson-picture';
import { SportPaths } from '@/components/sport-paths';
import { h2 } from '@/components/type';
import { humanise, libraryItems, type LibraryItem } from '@/lib/content';
import { db } from '@/lib/db';
import { exercises } from '@/lib/exercises';
import { pathOrder } from '@/lib/skill-path';

export const metadata: Metadata = { title: 'Learn · FitSphere', description: 'Coach-checked lessons for boxing, strength and conditioning, and the gym.' };

// The Learn hub: every live sport as an equal path, so no sport is the front door. Lesson emails fall back here.
/** The first lesson of a sport: the start of its skill path, else its first beginner item. */
function firstLesson(items: LibraryItem[], links: Awaited<ReturnType<typeof prerequisiteLinks>>) {
  const skills = new Set(items.filter((i) => i.kind === 'skill').map((i) => i.slug));
  const pairs = links.flatMap((l) => (l.from && l.to && skills.has(l.from.slug) && skills.has(l.to.slug) ? [[l.from.slug, l.to.slug] as [string, string]] : []));
  const onPath = [...skills].filter((s) => pairs.some(([x, y]) => x === s || y === s));
  const start = onPath.length > 1 ? pathOrder(onPath, pairs)[0] : undefined;
  return items.find((i) => i.slug === start) ?? items.find((i) => i.level === 'beginner') ?? items[0];
}

async function Paths() {
  await connection();
  const [{ data, error }, links] = await Promise.all([db().from('categories').select('id, name, tagline, is_live').order('sort'), prerequisiteLinks()]);
  if (error) throw error;
  const live = data.filter((c) => c.is_live);
  const libraries = await Promise.all(live.map((c) => libraryItems(c.id)));
  const starts = live.flatMap((c, i) => {
    const item = firstLesson(libraries[i]!, links);
    return item ? [{ category: c, item }] : [];
  });
  return (
    <>
      <SportPaths
        paths={live.map((c, i) => ({ id: c.id, name: c.name, tagline: c.tagline, count: libraries[i]!.length }))}
        planned={data.filter((c) => !c.is_live).map((c) => c.name)}
      />
      {starts.length ? (
        <section aria-labelledby="start" className="mt-8 flex flex-col gap-6">
          <h2 id="start" className={h2}>
            Start here
          </h2>
          <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {starts.map(({ category, item }) => (
              <li key={category.id}>
                <Link href={`/learn/${category.id}/${item.slug}`} className="group flex flex-col gap-1.5">
                  <LessonPicture category={category.id} item={item} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" />
                  <span className="mt-2 text-[14px] text-muted">First in {category.name}</span>
                  <span className="text-[20px] font-semibold leading-tight">{item.title}</span>
                  <span className="text-[14px] text-ink-soft">{[humanise(item.level), item.durationMin ? `${item.durationMin} min` : null].filter(Boolean).join(' · ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export default function LearnPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 pb-20 pt-8 md:px-10">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-display text-[clamp(56px,9vw,140px)] font-normal uppercase leading-[0.85]">Learn</h1>
        <p className="m-0 max-w-[60ch] text-[18px] leading-[1.5] text-ink-soft">Pick a path. Every lesson has steps, common mistakes and safety notes, and a second coach checks it before it goes live.</p>
      </div>
      <Suspense fallback={<div className="min-h-[240px]" />}>
        <Paths />
      </Suspense>
      <Link href="/exercises" className="group flex flex-col gap-2 bg-mist p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <span className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold">Reference</span>
          <span className="text-[24px] font-semibold leading-tight">Every exercise, A to Z</span>
          <span className="text-[16px] text-ink-soft">Steps, photos and worked muscles for {exercises().length} exercises. Search by name, muscle or equipment.</span>
        </span>
        <span className="text-[16px] font-medium underline underline-offset-4">Browse exercises</span>
      </Link>
      <Link href="/form-check" className="flex flex-col gap-2 bg-volt p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <span className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold">AI form check</span>
          <span className="text-[24px] font-semibold leading-tight">Film a set, see what to fix</span>
          <span className="text-[16px]">Squat, deadlift, push-up, overhead press, lunge and jab. Your video stays on your phone.</span>
        </span>
        <span className="text-[16px] font-medium underline underline-offset-4">Check my form</span>
      </Link>
    </main>
  );
}
