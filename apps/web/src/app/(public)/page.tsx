import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { HomeFaq } from '@/components/home-faq';
import { HomeFinder } from '@/components/home-finder';
import { JsonLd } from '@/components/json-ld';
import { SampleSession } from '@/components/sample-session';
import { eyebrow, h2, lead } from '@/components/type';
import { itemNoun, libraryItems } from '@/lib/content';
import { siteUrl } from '@/lib/site';
import { sportPitch } from '@/lib/sports';
import { db } from '@/lib/db';

// C-Landing (M6-01), short on purpose: what it is, one real session, everything you can open, the sports, questions.
// Every session, sport and count comes from the database: nothing is invented. Ask AI and hiring are closed in the
// beta (M6-10), so the page does not offer them.
// Multi-sport (decision-multi-sport): no sport is the front door. The hero shows what is live today, and a sport that
// is not live (cricket) is named only as planned.

export const metadata: Metadata = {
  title: 'Learn boxing and gym training: free beginner plans · FitSphere',
  description: 'New to training? Start a free beginner plan, learn each move step by step, look up exercises and check your form on your phone. Boxing, strength and gym.',
};

// Tells Google the site's name, so results do not show the vercel.app address as the name.
const siteData = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'FitSphere', url: `${siteUrl}/` };

// The account delete action lands here with ?deleted=1, so the person sees that it worked.
async function DeletedNotice({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const { deleted } = await searchParams;
  return deleted === '1' ? (
    <p role="status" className="m-0 self-start rounded-card border-l-4 border-success bg-success-soft px-4 py-3 text-[15px] font-medium text-ink">
      Your account and everything personal in it have been deleted.
    </p>
  ) : null;
}

// One photograph per sport card. The gym frame is a licensed stand-in (credit in the footer).
const sportPhoto: Record<string, string> = { boxing: '/images/coach-pads.webp', sc: '/images/squat-bw.jpg', gym: '/images/gym-curls.webp' };

async function Sports() {
  // Live data: read at request time, never at build time.
  await connection();
  const categories = await db().from('categories').select('id, name, tagline, is_live').order('sort');
  if (categories.error) throw categories.error;
  const live = categories.data.filter((c) => c.is_live);
  const counts = Object.fromEntries(await Promise.all(live.map(async (c) => [c.id, (await libraryItems(c.id)).length] as const)));
  const planned = categories.data.filter((c) => !c.is_live).map((c) => c.name);
  return (
    <section aria-labelledby="paths">
      <div className="wrap flex flex-col gap-8 py-14 md:py-20">
        <div className="flex flex-col gap-4">
          <p className={eyebrow}>{live.length} sports live</p>
          <h2 id="paths" className={h2}>
            Pick your sport
          </h2>
        </div>
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {live.map((c) => (
            <li key={c.id}>
              <Link href={`/learn/${c.id}`} className="lift group flex h-full flex-col overflow-hidden rounded-panel border border-line bg-paper hover:text-ink">
                <span className="zoom relative block aspect-[2/1] bg-ink">
                  {sportPhoto[c.id] ? <Image src={sportPhoto[c.id]!} alt="" fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover object-[50%_35%]" /> : null}
                </span>
                <span className="flex flex-1 flex-col gap-3 p-5 md:p-7">
                  <span className="font-display text-[34px] uppercase leading-none">{c.name}</span>
                  <span className="text-[16px] leading-[1.5] text-ink-soft">{sportPitch[c.id] ?? c.tagline}</span>
                  <span className="mt-auto flex items-baseline justify-between gap-4 pt-2">
                    <span className="text-[16px] font-semibold">
                      {counts[c.id] ?? 0} {itemNoun(c.id, counts[c.id] ?? 0)}
                    </span>
                    <span aria-hidden="true" className="text-[24px] leading-none transition-transform duration-300 ease-out group-hover:translate-x-1.5">
                      →
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {planned.length ? <p className="m-0 text-[14px] text-muted">Planned, not on FitSphere yet: {planned.join(', ')}.</p> : null}
      </div>
    </section>
  );
}

function ForCoaches() {
  return (
    <section aria-labelledby="forcoaches" className="bg-ink text-paper">
      <div className="wrap flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
        <div className="flex max-w-[640px] flex-col gap-3">
          <h2 id="forcoaches" className="m-0 font-display text-[36px] font-normal uppercase leading-none">
            Are you a coach?
          </h2>
          <p className="m-0 text-[16px] leading-[1.5] text-mist">Build a program, send your athletes one link, and see who trained. New clients cannot hire you here yet: hiring is closed during the beta.</p>
        </div>
        <Link href="/for-coaches" className={buttonClass({ variant: 'volt' })}>
          Coach with FitSphere
        </Link>
      </div>
    </section>
  );
}

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <main>
      <JsonLd data={siteData} />
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex flex-col justify-center py-8 md:py-14 md:min-h-[min(760px,calc(100svh-65px))]">
          <div className="hero-text grid grid-cols-1 items-center gap-x-6 gap-y-10 md:grid-cols-12">
            <div className="flex flex-col gap-4 md:col-span-7 md:gap-6">
              {/* Inside the hero, which runs up under the fixed header. */}
              <Suspense fallback={null}>
                <DeletedNotice searchParams={searchParams} />
              </Suspense>
              <p className={`${eyebrow} animate-enter text-mist`}>₹0 to start · boxing, S&amp;C, gym</p>
              <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] max-[359px]:text-[42px] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">
                Learn boxing and gym training, <span className="text-volt">step by step.</span>
              </h1>
              <p className={`${lead} animate-enter text-mist [--d:160ms]`}>New to training? Follow a free beginner plan, learn each move, and check your form with your phone.</p>
              <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
                <Link href="/start" className={buttonClass({ variant: 'volt' })}>
                  New? Start here
                </Link>
                <a href="#sample" className={buttonClass({ variant: 'ghost' })}>
                  See a sample session
                </a>
              </div>
            </div>
            <div className="zoom relative hidden animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:block md:h-[min(600px,calc(100svh-176px))]">
              <Image src="/images/heavybag.jpg" alt="A boxer working the heavy bag in a gym" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={<div id="sample" className="min-h-[480px]" />}>
        <SampleSession />
      </Suspense>
      <HomeFinder />
      <Suspense fallback={<div className="min-h-[560px]" />}>
        <Sports />
      </Suspense>
      <HomeFaq />
      <ForCoaches />
    </main>
  );
}
