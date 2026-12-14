import { buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense, type CSSProperties } from 'react';
import { LessonPicture } from '@/components/lesson-picture';
import { MuscleKey } from '@/components/muscle-map';
import { PhoneShot } from '@/components/phone-shot';
import { CoachCard } from '@/components/coach-card';
import { MomentLoader } from '@/components/moment-loader';
import { eyebrow, h2, lead } from '@/components/type';
import { humanise, itemNoun, libraryItems, type LibraryItem } from '@/lib/content';
import { sportPitch } from '@/lib/sports';
import { db } from '@/lib/db';
import { onePerGroup } from '@/lib/variety';
import { prerequisiteLinks, skillOrder } from './learn/[category]/skill-path';

// C-Landing (M6-01). Every lesson, coach and count comes from the database: nothing is invented. A section with
// nothing to show is left out. Ask AI and hiring are closed in the beta (M6-10), so the page does not offer them.
// Multi-sport (decision-multi-sport): no sport is the front door. The hero shows what is live today, and a sport that
// is not live (cricket) is named only as planned.

// The account delete action lands here with ?deleted=1, so the person sees that it worked.
async function DeletedNotice({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const { deleted } = await searchParams;
  return deleted === '1' ? (
    <p role="status" className="m-0 self-start rounded-card border-l-4 border-success bg-success-soft px-4 py-3 text-[15px] font-medium text-ink">
      Your account and everything personal in it have been deleted.
    </p>
  ) : null;
}

const wrap = 'wrap';
const more = 'draw self-start pb-0.5 text-[16px] font-semibold hover:text-ink';
// Every section after the hero is one screen tall on a desktop (taste-skill SR-2); on a phone it grows with what it holds.
// One screen is the window less the 65px sticky header.
const screen = 'flex flex-col justify-center py-16 md:py-20 lg:min-h-screen';
// Splits sit on the 12-column grid, so every right column starts on a shared line.
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

// Real screens from e2e/app-shots.spec.ts, labelled once as examples.
const screens = [
  { src: '/images/app/today.jpg', alt: 'The Today screen: this week’s sessions from two programs and the gym workout for today', title: 'The Today schedule', text: 'Sessions from every program you follow, on one schedule.' },
  { src: '/images/app/timer.jpg', alt: 'The session player: a round timer at 1:17 in round 1 of 3, with the coach’s cue', title: 'The round timer', text: 'Rounds, rest and your coach’s cue, big enough to read mid-round.' },
  { src: '/images/app/progress.jpg', alt: 'The progress screen: workouts done, adherence and hard sets per muscle this week', title: 'The progress screen', text: 'Workouts done, adherence and hard sets per muscle, from your own log.' },
];

// One photograph per sport card. The gym frame is a licensed stand-in (credit in the footer).
const sportPhoto: Record<string, string> = { boxing: '/images/gloves-red.jpg', sc: '/images/squat-bw.jpg', gym: '/images/gym-curls.webp' };

/** Four starter lessons in one row: two columns on a phone, four from a laptop up. */
function LessonRow({ items }: { items: { category: string; item: LibraryItem }[] }) {
  return (
    <>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 lg:grid-cols-4 lg:gap-x-5">
        {items.map(({ category, item }) => (
          <li key={item.slug}>
            <Link href={`/learn/${category}/${item.slug}`} className="group flex h-full flex-col gap-1.5 hover:text-ink">
              <LessonPicture category={category} item={item} sizes="(min-width: 1024px) 36vw, 75vw" />
              <span className="mt-2 text-[14px] text-muted">{humanise(item.discipline)}</span>
              <span className="text-[18px] font-semibold leading-tight decoration-[1.5px] underline-offset-4 group-hover:underline">{item.title}</span>
              <span className="text-[14px] text-ink-soft">{[humanise(item.level), item.durationMin ? `${item.durationMin} min` : null].filter(Boolean).join(' · ')}</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.some(({ item }) => !item.videoId && item.worked.length) ? <MuscleKey /> : null}
    </>
  );
}

async function Sections() {
  // Live data: read at request time, never at build time.
  await connection();
  const [boxing, sc, gym, coaches, categories, links] = await Promise.all([
    libraryItems('boxing'),
    libraryItems('sc'),
    libraryItems('gym'),
    db().rpc('find_coaches', {}),
    db().from('categories').select('id, name, tagline, is_live').order('sort'),
    prerequisiteLinks(),
  ]);
  if (coaches.error) throw coaches.error;
  if (categories.error) throw categories.error;
  // One demo profile reads as an empty marketplace; the list shows once three coaches are live.
  const liveCoaches = coaches.data.length >= 3 ? coaches.data.slice(0, 3) : [];
  const live = categories.data.filter((c) => c.is_live);
  const loaded: Record<string, number> = { boxing: boxing.length, sc: sc.length, gym: gym.length };
  // A sport added later gets its real count too.
  const counts = Object.fromEntries(await Promise.all(live.map(async (c) => [c.id, loaded[c.id] ?? (await libraryItems(c.id)).length] as const)));
  // The first steps of the skill path, not the first titles in A to Z order (which were the cool-down and the warm-up).
  const path = skillOrder(boxing, links);
  const firstBoxing = [...path.flatMap((slug) => boxing.filter((i) => i.slug === slug)), ...boxing.filter((i) => !path.includes(i.slug))];
  const starters = [...firstBoxing.slice(0, 2).map((item) => ({ category: 'boxing', item })), ...onePerGroup(gym, 2).map((item) => ({ category: 'gym', item }))];
  const planned = categories.data.filter((c) => !c.is_live).map((c) => c.name);
  return (
    <>
      <section aria-labelledby="paths">
        <div className={`${wrap} ${screen} gap-10`}>
          <div className="flex flex-col gap-4">
            <p className={eyebrow}>{live.length} sports live</p>
            <h2 id="paths" className={h2}>
              Training paths by sport
            </h2>
          </div>
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
            {live.map((c) => (
              <li key={c.id}>
                <Link href={`/learn/${c.id}`} className="lift group flex h-full flex-col overflow-hidden rounded-panel border border-line bg-paper hover:text-ink">
                  <span className="zoom relative block aspect-[4/3] bg-ink">
                    {sportPhoto[c.id] ? <Image src={sportPhoto[c.id]!} alt="" fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" /> : null}
                  </span>
                  <span className="flex flex-1 flex-col gap-3 p-6 md:p-7">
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

      {starters.length ? (
        <section aria-labelledby="starters" className="bg-mist">
          <div className={`${wrap} ${screen} gap-10`}>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div className="flex flex-col gap-4">
                <p className={eyebrow}>Free lessons</p>
                <h2 id="starters" className={h2}>
                  Beginner boxing and gym lessons
                </h2>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {boxing.length ? (
                  <Link href="/learn/boxing" className={more}>
                    All {boxing.length} boxing lessons
                  </Link>
                ) : null}
                {gym.length ? (
                  <Link href="/learn/gym" className={more}>
                    All {gym.length} gym exercises
                  </Link>
                ) : null}
              </div>
            </div>
            <LessonRow items={starters} />
          </div>
        </section>
      ) : null}

      {sc.length ? (
        <section
          aria-labelledby="strength"
          className="bg-ink text-paper"
          data-moment="iris-opens"
          data-moment-opts='{"from": "surface"}'
          // The kit's moment reads its grounds from these names.
          style={{ '--bg': '#111111', '--surface': '#f5f5f5', '--p-surface': '#f5f5f5', '--p-bg': '#ffffff', '--p-inv-bg': '#111111', '--accent': '#d4f000', '--r-lg': '28px' } as CSSProperties}
        >
          <div className={`${wrap} ${screen} ${split} lg:content-center`}>
            <div className="flex flex-col gap-5 md:col-span-6">
              <p className={`${eyebrow} text-mist`}>Strength and conditioning</p>
              <h2 id="strength" className={h2}>
                Strength exercises for any sport
              </h2>
              <p className={`${lead} text-mist`}>Strength, power and conditioning you can train on its own, for the gym, or next to a sport. Each exercise names what it builds.</p>
              <ul className="m-0 flex list-none flex-col p-0">
                {sc.slice(0, 3).map((i) => (
                  <li key={i.slug} className="border-t border-ink-soft last:border-b">
                    <Link href={`/learn/sc/${i.slug}`} className="group flex min-h-14 items-center justify-between gap-4 py-3 text-paper hover:text-volt">
                      <span className="flex flex-col">
                        <span className="text-[17px] font-medium">{i.title}</span>
                        <span className="text-[14px] text-line-strong">{[humanise(i.level), i.equipment.map(humanise).join(', ') || 'No equipment'].join(' · ')}</span>
                      </span>
                      {i.supports[0] ? <span className="flex-none rounded-pill bg-volt px-3 py-1 text-[13px] font-semibold text-ink">{humanise(i.supports[0])}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/learn/sc" className={`${buttonClass({ variant: 'volt' })} self-start`}>
                See all {sc.length} S&amp;C exercises
              </Link>
            </div>
            <div className="zoom relative aspect-[4/3] overflow-hidden rounded-panel md:col-span-6 md:aspect-auto md:h-full md:min-h-[520px]">
              <Image src="/images/squat-bw.jpg" alt="An athlete holding a deep barbell squat" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
          </div>
          {/* The dealt moment, iris-opens, mounts after this section hydrates. */}
          <MomentLoader />
        </section>
      ) : null}

      {liveCoaches.length ? (
        <section aria-labelledby="coaches">
          <div className={`${wrap} ${screen} gap-10`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-4">
                <p className={eyebrow}>Coaches</p>
                <h2 id="coaches" className={h2}>
                  Coaches who build the plans
                </h2>
              </div>
              <Link href="/coaches" className={more}>
                Meet the coaches
              </Link>
            </div>
            <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
              {liveCoaches.map((c) => (
                <CoachCard key={c.coach_id} c={c} shortlist={null} />
              ))}
            </ul>
            <p className="m-0 text-[14px] text-muted">Years of experience are self-reported. Checked credentials show on each profile.</p>
          </div>
        </section>
      ) : null}
    </>
  );
}

function ForCoaches() {
  return (
    <section aria-labelledby="forcoaches" className="bg-ink text-paper">
      <div className={`${wrap} ${screen} ${split} lg:content-center`}>
        <div className="flex flex-col gap-5 md:col-span-6">
          <p className={`${eyebrow} text-mist`}>For coaches</p>
          <h2 id="forcoaches" className={h2}>
            Coaching tools that show who trained
          </h2>
          <p className={`${lead} text-mist`}>Build the program, send one link on WhatsApp, and every session your athletes log lands on one screen. Missed sessions and hard weeks come to the top.</p>
          <Link href="/for-coaches" className={`${buttonClass({ variant: 'volt' })} self-start`}>
            Coach with FitSphere
          </Link>
        </div>
        <div className="zoom relative aspect-[4/3] overflow-hidden rounded-panel md:col-span-6 md:aspect-auto md:h-full md:min-h-[480px]">
          <Image src="/images/coach-pads.webp" alt="A coach holds focus pads while a boxer throws a punch" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <main>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex min-h-[calc(100svh-65px)] flex-col justify-center py-12 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-6 md:col-span-7">
            {/* Inside the hero, which runs up under the fixed header. */}
            <Suspense fallback={null}>
              <DeletedNotice searchParams={searchParams} />
            </Suspense>
            <p className={`${eyebrow} animate-enter text-mist`}>₹0 to start · boxing, S&amp;C, gym</p>
            <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">
              Boxing and gym training with <span className="text-volt">real coaches.</span>
            </h1>
            <p className={`${lead} animate-enter text-mist [--d:160ms]`}>Boxing, strength and conditioning, and gym training, with coach-built plans and a log your coach reads.</p>
            <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
              <Link href="/start" className={buttonClass({ variant: 'volt' })}>
                Start training free
              </Link>
              <Link href="/learn" className={buttonClass({ variant: 'ghost' })}>
                Explore lessons
              </Link>
            </div>
            {/* New-user path M6: the form check is the hook for someone who knows nothing yet. */}
            <Link href="/form-check" className="draw animate-enter self-start pb-0.5 text-[16px] font-semibold text-paper [--d:320ms] hover:text-volt">
              Check your jab now. The video stays on your phone. →
            </Link>
          </div>
          <div className="zoom relative hidden animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:block md:h-[min(720px,calc(100svh-176px))]">
            <Image src="/images/heavybag.jpg" alt="A boxer working the heavy bag in a gym" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
          </div>
        </div>
        </div>
      </section>

      <section aria-labelledby="app" className="bg-mist">
        <div className={`${wrap} ${screen} ${split} lg:content-center`}>
          <div className="flex flex-col gap-5 md:col-span-5">
            <p className={eyebrow}>The app</p>
            <h2 id="app" className={h2}>
              Your training app, in one place
            </h2>
            <p className={`${lead} text-ink-soft`}>Follow your coach’s plan, run every round on the timer, and watch the numbers move.</p>
            <ol className="m-0 flex list-none flex-col p-0">
              {screens.map((s) => (
                <li key={s.src} className="flex flex-col gap-1 border-t border-line-strong py-4 last:border-b">
                  <span className="flex flex-col gap-1">
                    <strong className="text-[18px] font-semibold">{s.title}</strong>
                    <span className="text-[15px] leading-[1.5] text-ink-soft">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="m-0 text-[14px] text-muted">Example screens with sample data.</p>
          </div>
          <ul aria-label="App screens" className="m-0 grid list-none grid-cols-3 gap-3 p-0 md:col-span-7 md:gap-5">
            {screens.map((s) => (
              <li key={s.src}>
                <PhoneShot src={s.src} alt={s.alt} eager className="w-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-screen" />}>
        <Sections />
      </Suspense>
      <ForCoaches />
    </main>
  );
}
