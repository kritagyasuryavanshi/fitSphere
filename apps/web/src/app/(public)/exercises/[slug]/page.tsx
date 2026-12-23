import { Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MuscleMap } from '@/components/muscle-map';
import { h3 } from '@/components/type';
import { humanise } from '@/lib/content';
import { alsoWorks, exercises, findExercise, lessonFor, mainTargets } from '@/lib/exercises';
import { movementFor, movements } from '@/lib/form-check';
import { JsonLd } from '@/components/json-ld';
import { breadcrumbs, snippet } from '@/lib/site';

export function generateStaticParams() {
  return exercises().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<'/exercises/[slug]'>): Promise<Metadata> {
  const e = findExercise((await params).slug);
  return e ? { title: `${e.name}: how to do it and muscles worked · FitSphere`, description: snippet(e.steps.join(' ')) } : { title: 'Not found · FitSphere' };
}

async function Exercise({ params }: PageProps<'/exercises/[slug]'>) {
  const e = findExercise((await params).slug);
  if (!e) notFound();
  const labels = ['Start', 'Finish'];
  const check = movements.find((m) => m.id === movementFor(e.slug));
  const lesson = lessonFor(e.slug);
  const also = alsoWorks(e);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 pb-20 pt-8 md:px-10">
      <JsonLd data={breadcrumbs([['Exercises', '/exercises'], [e.name, `/exercises/${e.slug}`]])} />
      <Link href="/exercises" className="self-start text-[14px] font-medium underline underline-offset-4">
        All exercises
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-display text-[clamp(44px,7vw,96px)] font-normal uppercase leading-[0.9]">{e.name}</h1>
        <p className="m-0 flex flex-wrap items-center gap-2 text-[16px] text-ink-soft">
          <Tag variant="outline">Reference</Tag>
          {[humanise(e.level), humanise(e.equipment), humanise(e.category)].join(' · ')}
        </p>
      </div>
      {lesson ? (
        <Link href={lesson} className="flex flex-col gap-1 self-start bg-ink p-5 text-paper hover:text-paper md:min-w-[420px]">
          <span className="text-[13px] font-semibold text-volt">FitSphere has a full lesson</span>
          <span className="text-[20px] font-semibold leading-tight">Cues, common mistakes, safety and dose →</span>
        </Link>
      ) : null}

      {e.images.length ? (
        <ul aria-label="Positions" className="m-0 grid list-none grid-cols-2 gap-2 p-0 md:gap-4">
          {e.images.map((src, i) => (
            <li key={src} className="flex flex-col gap-2">
              <div className="relative aspect-[4/3] overflow-hidden bg-mist rounded-card">
                {/* unoptimized: outside photos would use up the Vercel image quota. */}
                <Image src={src} alt={`${e.name}, ${(labels[i] ?? `position ${i + 1}`).toLowerCase()} position`} fill unoptimized priority={i === 0} sizes="(min-width: 768px) 560px, 50vw" className="object-cover" />
              </div>
              <span className="text-[14px] font-medium text-muted">{labels[i] ?? `Position ${i + 1}`}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-10 md:grid-cols-[1fr_340px]">
        <section aria-labelledby="steps" className="flex flex-col gap-4">
          <h2 id="steps" className={h3}>
            How to do it
          </h2>
          <ol className="m-0 flex flex-col gap-3 pl-6 text-[17px] leading-[1.55]">
            {e.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="muscles" className="flex flex-col gap-4">
          <h2 id="muscles" className={h3}>
            Muscles
          </h2>
          <p className="m-0 text-[16px]">
            <strong className="font-semibold">Mainly:</strong> {mainTargets(e).join(', ')}
            {also.length ? (
              <>
                <br />
                <strong className="font-semibold">Also works:</strong> {also.join(', ')}
              </>
            ) : null}
          </p>
          {e.muscles.length ? <MuscleMap muscles={e.muscles} /> : null}
        </section>
      </div>

      {check ? (
        <Link href={`/form-check?m=${check.id}`} className="flex flex-col gap-1 self-start bg-volt p-6 md:min-w-[480px]">
          <span className="text-[13px] font-semibold">AI form check</span>
          <span className="text-[22px] font-semibold leading-tight">Film a set and check your {check.name.toLowerCase()}</span>
          <span className="text-[15px]">Your video stays on your phone.</span>
        </Link>
      ) : null}

      <p className="m-0 max-w-[70ch] border-t border-line pt-6 text-[14px] text-muted">
        {e.ours ? 'Written by FitSphere. ' : 'From free-exercise-db, a public-domain exercise database. '}
        {e.corrected ? 'We corrected a mistake in its steps. ' : ''}A FitSphere coach has not checked this entry. Stop if anything hurts, and ask a coach before a new heavy lift.
      </p>
    </main>
  );
}

export default function ExercisePage(props: PageProps<'/exercises/[slug]'>) {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen w-full max-w-[1200px]" />}>
      <Exercise {...props} />
    </Suspense>
  );
}
