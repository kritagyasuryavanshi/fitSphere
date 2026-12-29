import { lessonPhotos } from '@/components/lesson-picture';
import Image from 'next/image';
import { buttonClass, Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { CardSections } from '@/components/card-sections';
import { MuscleMap } from '@/components/muscle-map';
import { humanise, lessonBySlug, levelLabel } from '@/lib/content';
import { movementFor, movements } from '@/lib/form-check';
import { JsonLd } from '@/components/json-ld';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';
import { breadcrumbs, snippet } from '@/lib/site';
import { Progress } from './progress';
import { PositionList, Video } from './video';

export async function generateMetadata({ params }: PageProps<'/learn/[category]/[slug]'>): Promise<Metadata> {
  const { category, slug } = await params;
  const item = await lessonBySlug(category, slug);
  if (!item) return { title: 'Not found · FitSphere' };
  return {
    title: item.kind === 'guide' ? `${item.title} · FitSphere` : `${item.title}: steps and common mistakes · ${item.categoryName} · FitSphere`,
    description: snippet(item.summary),
    // A sample is a placeholder until a coach replaces it, so search engines skip it.
    ...(item.isSample ? { robots: { index: false } } : {}),
  };
}

const goals: Record<string, string> = { build_muscle: 'Build muscle', get_stronger: 'Get stronger', lose_fat: 'Lose fat', get_fitter: 'Get fitter' };

/** The tool each nutrition guide leads to. */
const guideTools: Record<string, { href: string; label: string; note?: string }> = {
  'protein-for-training': {
    href: '/nutrition/protein',
    label: 'Work out your protein',
    // The stored steps give 0.4 g per kg for 3 to 4 meals, which adds up to less than the daily range over 3.
    note: 'About 0.4 g per kg at each meal suits 4 meals a day. With 3 meals, each one needs a little more. The calculator shows both.',
  },
  'water-and-hydration': { href: '/nutrition/water', label: 'Work out your water' },
  'eating-around-training': { href: '/nutrition#plate', label: 'Choose a meal' },
  'building-a-plate': { href: '/nutrition#plate', label: 'Choose a meal' },
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-6">
      <h2 className="m-0 text-[20px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

function ItemLinks({ items }: { items: { slug: string; title: string; level: string; category: string; isSample: boolean }[] }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((i) => (
        <li key={i.slug} className="border-b border-line last:border-0">
          <Link href={`/learn/${i.category}/${i.slug}`} className="flex min-h-14 items-center justify-between gap-4 py-2">
            <span className="text-[16px] font-medium">{i.title}</span>
            <span className="text-[14px] text-muted">
              {levelLabel(i.category, i.level)}
              {i.isSample ? ' · Sample' : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Lesson({ params }: PageProps<'/learn/[category]/[slug]'>) {
  const { category, slug } = await params;
  const item = await lessonBySlug(category, slug);
  if (!item) notFound();
  // A nutrition guide is an article: no video, no equipment, no level.
  const guide = item.kind === 'guide';
  const tool = guide ? guideTools[item.slug] : undefined;
  const meta = guide
    ? item.durationMin ? `${item.durationMin} min read` : ''
    : [levelLabel(category, item.level), item.durationMin ? `${item.durationMin} min` : null, item.equipment.length ? item.equipment.map(humanise).join(', ') : 'No equipment'].filter(Boolean).join(' · ');
  const repTable = item.dose.filter((d) => d.goal);
  const typical = item.dose.filter((d) => d.value);
  // A reviewed card has no coach author: FitSphere wrote it and the owner reviewed it (decision D1).
  const card = !item.isSample && !item.author;
  const check = category === 'boxing' ? movements.find((m) => m.id === movementFor(item.slug)) : undefined;

  // Nothing to show on the left (no video, no broken-link note, no key positions): the lesson leads in one column.
  const photo = item.videoId ? undefined : lessonPhotos[item.slug];
  const oneColumn = guide || (!item.videoId && !item.videoBroken && !item.positions.length && !photo);
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-8 md:px-10">
      <JsonLd data={breadcrumbs([guide ? ['Nutrition and diet', '/nutrition'] : [item.categoryName, `/learn/${category}`], [item.title, `/learn/${category}/${slug}`]])} />
      <nav aria-label="Breadcrumb" className="text-[14px] font-medium text-muted">
        {/* Guides belong to Nutrition and diet, though they are stored under S&C. */}
        {guide ? (
          <Link href="/nutrition" className="underline underline-offset-4">
            Nutrition and diet
          </Link>
        ) : (
          <>
            <Link href={`/learn/${category}`} className="underline underline-offset-4">
              {item.categoryName}
            </Link>{' '}
            · {item.discipline}
          </>
        )}
      </nav>

      <div className={`mt-6 grid gap-10 ${oneColumn ? 'max-w-[760px]' : 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'}`}>
        {oneColumn ? null : (
        <div className="flex flex-col gap-6">
          {item.videoId ? (
            <Video id={item.videoId} title={item.title} start={item.videoStart} end={item.videoEnd} positions={item.positions} />
          ) : (
            <>
              {/* No empty video box before the lesson: only a broken link is worth a note. */}
              {item.videoBroken ? <p className="m-0 bg-mist p-4 text-[15px] text-muted rounded-card">This video is not available right now. The coach is fixing the link.</p> : null}
              {photo ? (
                <figure className="m-0 flex flex-col gap-2">
                  <span className={`relative block w-full overflow-hidden bg-ink rounded-card ${photo.tall ? 'aspect-[2/3] max-w-[440px]' : 'aspect-[4/3]'}`}>
                    <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 768px) 55vw, 100vw" className={`object-cover ${photo.position ?? ''}`} />
                  </span>
                  <figcaption className="text-[13px] text-muted">
                    <a href={photo.href} target="_blank" rel="noopener" className="underline underline-offset-4">
                      {photo.credit}
                    </a>
                  </figcaption>
                </figure>
              ) : null}
              <PositionList positions={item.positions} />
            </>
          )}
        </div>
        )}

        <div className="flex flex-col gap-4">
          <h1 className="m-0 font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[84px]">{item.title}</h1>
          {meta ? <p className="m-0 text-[16px] text-muted">{meta}</p> : null}
          <div className="flex flex-wrap gap-2">
            {item.isSample ? <Tag variant="warning">Sample, awaiting a coach</Tag> : <Tag variant="success">{card ? 'Reviewed by FitSphere' : 'Coach-verified'}</Tag>}
            {item.supports.map((s) => (
              <Tag key={s}>Builds {humanise(s).toLowerCase()}</Tag>
            ))}
          </div>
          {item.summary ? <p className="m-0 text-[18px] leading-[1.5]">{item.summary}</p> : null}
          {tool ? (
            <div className="flex flex-col items-start gap-3">
              {tool.note ? <p className="m-0 text-[16px] leading-[1.5]">{tool.note}</p> : null}
              <Link href={tool.href} className={buttonClass({ variant: 'volt' })}>
                {tool.label}
              </Link>
            </div>
          ) : null}
          {card ? (
            <p className="m-0 text-[15px]">
              Written by <span className="font-medium">FitSphere</span>
              {item.reviewer ? <span className="text-muted"> · Reviewed by {item.reviewer}</span> : null}
            </p>
          ) : item.author ? (
            <p className="m-0 text-[15px]">
              Taught by <span className="font-medium">{item.author}</span>
              {item.reviewer ? <span className="text-muted"> · Reviewed by {item.reviewer}</span> : null}
            </p>
          ) : (
            <p className="m-0 text-[15px] text-muted">Sample items are placeholders until a coach replaces them.</p>
          )}
          <Suspense fallback={<div className="min-h-12" />}>
            <Progress itemId={item.id} path={`/learn/${category}/${slug}`} />
          </Suspense>
          {check ? (
            <Link href={`/form-check?m=${check.id}`} className="flex flex-col gap-1 bg-volt p-5">
              <span className="text-[13px] font-semibold">AI form check</span>
              <span className="text-[20px] font-semibold leading-tight">Film yourself and check your {check.name.toLowerCase()}</span>
              <span className="text-[15px]">Your video stays on your phone.</span>
            </Link>
          ) : null}
          {typical.map((d) => (
            <div key={d.value} className="bg-mist p-5 rounded-card">
              <p className="m-0 text-[14px] font-medium text-muted">{d.label}</p>
              <p className="m-0 font-display text-[32px] uppercase">{d.value}</p>
              <p className="m-0 text-[14px] text-muted">{d.note} Your coach may adjust this for you.</p>
            </div>
          ))}
          {item.muscleMap.length ? (
            <section aria-labelledby="muscles" className="flex flex-col gap-3 bg-mist p-5 rounded-card">
              <h2 id="muscles" className="m-0 text-[20px] font-medium">
                Muscles worked
              </h2>
              <MuscleMap muscles={item.muscleMap} />
            </section>
          ) : null}
        </div>
      </div>

      <div className="mt-12 flex max-w-[760px] flex-col gap-8">
        <Block title="Step by step">
          <ol className="m-0 flex list-none flex-col gap-4 p-0 text-[16px] leading-[1.5]">
            {item.steps.map((s, i) => (
              <li key={`${i}-${s}`} className="flex gap-4">
                <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-full bg-volt font-medium text-ink">
                  {i + 1}
                </span>
                <span className="pt-1">{s}</span>
              </li>
            ))}
          </ol>
        </Block>
        <CardSections notes={item.notes} faults={item.cardFaults} />
        {item.faults.length && !item.cardFaults.length ? (
          <Block title="Do this, not that">
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {item.faults.map((f, i) => (
                <li key={i} className="grid gap-px bg-line sm:grid-cols-2">
                  {f.wrong ? (
                    <p className="m-0 flex gap-3 bg-danger-soft p-4 text-[15px] leading-[1.45]">
                      <span className="flex-none whitespace-nowrap font-semibold text-danger">✕ Don&apos;t</span>
                      <span>{f.wrong}</span>
                    </p>
                  ) : null}
                  {f.right ? (
                    <p className="m-0 flex gap-3 bg-success-soft p-4 text-[15px] leading-[1.45]">
                      <span className="flex-none whitespace-nowrap font-semibold text-success">✓ Do</span>
                      <span>{f.right}</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {item.mistakes && !item.cardFaults.length ? (
          <Block title="Common mistakes">
            <p className="m-0 text-[16px] leading-[1.5]">{item.mistakes}</p>
          </Block>
        ) : null}
        <Block title="Safety">
          <p className="m-0 text-[16px] leading-[1.5]">{item.safety.charAt(0).toUpperCase() + item.safety.slice(1)}</p>
        </Block>
        {/* New-user path M6: a way into the AI guide from the lesson. Signed-out visitors go through sign-in first. */}
        {ASK_AI_VISIBLE ? (
          <Block title={guide ? 'Ask about this guide' : 'Ask about this lesson'}>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {(guide
                ? [`Explain ${item.title.toLowerCase()} in simple words.`, `How do I fit ${item.title.toLowerCase()} into my week?`]
                : [`How do I know I am doing ${item.title.toLowerCase()} right?`, `What should I practise before ${item.title.toLowerCase()}?`, `How do I make ${item.title.toLowerCase()} harder?`]
              ).map((q) => (
                <li key={q}>
                  <Link href={`/ask?ask=${encodeURIComponent(q)}`} className="flex min-h-11 items-center rounded-full border border-line-strong px-4 text-[15px] hover:border-ink">
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {repTable.length ? (
          <Block title="How to dose it for your goal">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line-strong">
                    {['Goal', 'Reps', 'Sets', 'Rest', 'How hard'].map((h) => (
                      <th key={h} scope="col" className="py-2 pr-4 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {repTable.map((d) => (
                    <tr key={d.goal} className="border-b border-line">
                      <th scope="row" className="py-3 pr-4 font-medium">
                        {goals[d.goal!] ?? humanise(d.goal!)}
                      </th>
                      <td className="py-3 pr-4">{d.reps}</td>
                      <td className="py-3 pr-4">{d.sets}</td>
                      <td className="py-3 pr-4">{d.rest}</td>
                      <td className="py-3 pr-4">{d.effort}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="m-0 text-[14px] text-muted">General guidance from the lesson. Your coach&apos;s program sets your exact dose.</p>
          </Block>
        ) : null}
        {item.prerequisites.length ? (
          <Block title="Learn this first">
            <ItemLinks items={item.prerequisites} />
          </Block>
        ) : null}
        {item.next.length ? (
          <Block title="Practise it next">
            <ItemLinks items={item.next} />
          </Block>
        ) : null}
        {item.related.length ? (
          <Block title={category === 'gym' ? 'No kit free? Try these' : 'Related'}>
            <ItemLinks items={item.related} />
          </Block>
        ) : null}
      </div>
    </main>
  );
}

export default function LessonPage(props: PageProps<'/learn/[category]/[slug]'>) {
  return (
    <Suspense fallback={<main className="mx-auto min-h-[60vh] w-full max-w-[1200px]" />}>
      <Lesson {...props} />
    </Suspense>
  );
}
