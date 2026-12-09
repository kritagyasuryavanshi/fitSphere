import { buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { LessonPicture } from '@/components/lesson-picture';
import { MuscleKey } from '@/components/muscle-map';
import { PhoneShot } from '@/components/phone-shot';
import { SportPaths } from '@/components/sport-paths';
import { h2, lead } from '@/components/type';
import { humanise, libraryItems, type LibraryItem } from '@/lib/content';
import { db } from '@/lib/db';
import { onePerGroup } from '@/lib/variety';

// C-Landing (M6-01). Every lesson, coach and count comes from the database: nothing is invented. A section with
// nothing to show is left out. Ask AI and hiring are closed in the beta (M6-10), so the page does not offer them.
// Multi-sport (decision-multi-sport): no sport is the front door. The hero shows what is live today, and a sport that
// is not live (cricket) is named only as planned.

// The account delete action lands here with ?deleted=1, so the person sees that it worked.
async function DeletedNotice({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const { deleted } = await searchParams;
  return deleted === '1' ? (
    <p role="status" className="mx-auto mt-4 w-full max-w-[1440px] border-l-4 border-success bg-success-soft px-4 py-3 text-[15px] font-medium md:px-10">
      Your account and everything personal in it have been deleted.
    </p>
  ) : null;
}

const wrap = 'mx-auto w-full max-w-[1440px] px-4 md:px-10';
const more = 'text-[16px] font-medium underline underline-offset-4';

// Real screens from e2e/app-shots.spec.ts, labelled as examples.
const screens = [
  { src: '/images/app/today.jpg', alt: 'The Today screen: this week’s sessions from two programs and the gym workout for today', title: 'Today', text: 'Sessions from every program you follow, on one schedule.' },
  { src: '/images/app/timer.jpg', alt: 'The session player: a round timer at 1:17 in round 1 of 3, with the coach’s cue', title: 'Session timer', text: 'Rounds, rest and your coach’s cue, big enough to read mid-round.' },
  { src: '/images/app/progress.jpg', alt: 'The progress screen: workouts done, adherence and hard sets per muscle this week', title: 'Progress', text: 'Workouts done, adherence and hard sets per muscle, from your own log.' },
];

/** The library as a picture row: one row you swipe on a phone, a grid from tablet up. */
function LessonRow({ items }: { items: { category: string; item: LibraryItem }[] }) {
  return (
    <>
    <ul className="-mx-4 m-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
      {items.map(({ category, item }) => (
        <li key={item.slug} className="w-[68%] flex-none snap-start sm:w-auto">
          <Link href={`/learn/${category}/${item.slug}`} className="group flex h-full flex-col gap-1.5">
            <LessonPicture category={category} item={item} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 68vw" />
            <span className="mt-2 text-[14px] text-muted">{humanise(item.discipline)}</span>
            <span className="text-[18px] font-semibold leading-tight">{item.title}</span>
            <span className="text-[14px] text-ink-soft">{[humanise(item.level), item.durationMin ? `${item.durationMin} min` : null, item.authorName].filter(Boolean).join(' · ')}</span>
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
  const [boxing, sc, gym, coaches, categories] = await Promise.all([
    libraryItems('boxing'),
    libraryItems('sc'),
    libraryItems('gym'),
    db().rpc('find_coaches', {}),
    db().from('categories').select('id, name, tagline, is_live').order('sort'),
  ]);
  if (coaches.error) throw coaches.error;
  if (categories.error) throw categories.error;
  // One demo profile reads as an empty marketplace; the list shows once three coaches are live.
  const liveCoaches = coaches.data.length >= 3 ? coaches.data.slice(0, 3) : [];
  const live = categories.data.filter((c) => c.is_live);
  const loaded: Record<string, number> = { boxing: boxing.length, sc: sc.length, gym: gym.length };
  // A sport added later gets its real count too.
  const counts = Object.fromEntries(await Promise.all(live.map(async (c) => [c.id, loaded[c.id] ?? (await libraryItems(c.id)).length] as const)));
  const starters = [...boxing.slice(0, 4).map((item) => ({ category: 'boxing', item })), ...onePerGroup(gym, 4).map((item) => ({ category: 'gym', item }))];
  const samples = starters.some((s) => s.item.isSample);
  return (
    <>
      <section aria-labelledby="paths" className={`${wrap} flex flex-col gap-6 py-12 md:py-16`}>
        <h2 id="paths" className={h2}>
          Pick your path
        </h2>
        <SportPaths
          paths={live.map((c) => ({ id: c.id, name: c.name, tagline: c.tagline, count: counts[c.id] ?? 0 }))}
          planned={categories.data.filter((c) => !c.is_live).map((c) => c.name)}
        />
      </section>

      {starters.length ? (
        <section aria-labelledby="starters" className={`${wrap} flex flex-col gap-6 pb-12 md:pb-16`}>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <h2 id="starters" className={h2}>
              Start with the basics
            </h2>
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
          {samples ? <p className="m-0 text-[14px] text-muted">Some lessons are samples until a coach writes their own.</p> : null}
        </section>
      ) : null}

      {sc.length ? (
        <section aria-labelledby="strength" className="bg-ink text-paper">
          <div className={`${wrap} grid gap-8 py-12 md:py-16 md:grid-cols-2`}>
            <div className="relative hidden min-h-[320px] overflow-hidden md:block">
              <Image src="/images/squat-bw.jpg" alt="An athlete holding a deep barbell squat" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col gap-5">
              <h2 id="strength" className={h2}>
                Strength for any sport.
              </h2>
              <p className={`${lead} text-mist`}>Strength, power and conditioning you can train on its own, for the gym, or next to a sport. Each exercise names what it builds.</p>
              <ul className="m-0 flex list-none flex-col p-0">
                {sc.slice(0, 3).map((i) => (
                  <li key={i.slug} className="border-t border-ink-soft">
                    <Link href={`/learn/sc/${i.slug}`} className="flex items-center justify-between gap-4 py-3 text-paper hover:text-volt">
                      <span className="flex flex-col">
                        <span className="text-[17px] font-medium">{i.title}</span>
                        <span className="text-[14px] text-line-strong">{[humanise(i.level), i.equipment.map(humanise).join(', ') || 'No equipment'].join(' · ')}</span>
                      </span>
                      {i.supports[0] ? <span className="flex-none bg-volt px-2 py-0.5 text-[13px] font-medium text-ink">{humanise(i.supports[0])}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/learn/sc" className={`${buttonClass({ variant: 'volt' })} self-start`}>
                See all {sc.length} S&amp;C exercises
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {liveCoaches.length ? (
        <section aria-labelledby="coaches" className={`${wrap} flex flex-col gap-6 py-12 md:py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="coaches" className={h2}>
              Built with real coaches.
            </h2>
            <Link href="/coaches" className={more}>
              Meet the coaches
            </Link>
          </div>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
            {liveCoaches.map((c) => (
              <li key={c.coach_id}>
                <Link href={`/coaches/${c.coach_id}`} className="flex h-full flex-col gap-1 bg-mist p-6 hover:bg-line">
                  <span className="text-[20px] font-semibold">{c.name}</span>
                  <span className="text-[14px] text-ink-soft">{[c.specialties.join(', '), c.coach_city, c.years ? `${c.years} years coaching` : null].filter(Boolean).join(' · ')}</span>
                  {c.headline ? <span className="mt-2 text-[15px]">{c.headline}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[14px] text-muted">Years of experience are self-reported. Checked credentials show on each profile.</p>
        </section>
      ) : null}
    </>
  );
}

function ForCoaches() {
  return (
    <section aria-labelledby="forcoaches" className="overflow-hidden bg-volt">
      <div className={`${wrap} grid items-center gap-10 pt-12 md:grid-cols-[1fr_auto] md:gap-16 md:py-16`}>
        <div className="flex flex-col gap-5">
          <h2 id="forcoaches" className={h2}>
            Coach? See who trained.
          </h2>
          <p className={lead}>Build the program, send one link on WhatsApp, and every session your athletes log lands on one screen. Missed sessions and hard weeks come to the top.</p>
          <Link href="/for-coaches" className={`${buttonClass()} self-start`}>
            Coach with FitSphere
          </Link>
          <p className="m-0 text-[14px] text-ink-soft">The screen is an example with sample data.</p>
        </div>
        <PhoneShot src="/images/app/coach-roster.jpg" alt="The coach screen: 4 active athletes, 41% average adherence, and Ravi flagged for 3 missed sessions" className="-mb-52 w-[220px] justify-self-center md:mb-0 md:w-[300px]" />
      </div>
    </section>
  );
}

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <main>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>
      <section className="relative flex min-h-[500px] items-end overflow-hidden bg-ink text-paper md:min-h-[640px]">
        <Image src="/images/heavybag.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
        <div className={`${wrap} relative flex flex-col gap-5 pb-12 md:pb-16`}>
          <h1 className="m-0 max-w-[1000px] font-display text-[56px] font-normal uppercase leading-[0.9] md:text-[clamp(72px,8vw,120px)]">Learn it. Train it. Get stronger.</h1>
          <p className={`${lead} text-mist`}>Boxing, strength and conditioning, and gym training, with coach-built plans and a log your coach reads.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/start" className={buttonClass({ variant: 'volt' })}>
              Start training free
            </Link>
            <Link href="/learn" className={buttonClass({ variant: 'ghost' })}>
              Explore lessons
            </Link>
          </div>
          {/* New-user path M6: the form check is the hook for someone who knows nothing yet. */}
          <Link href="/form-check" className="self-start text-[16px] font-semibold text-paper underline underline-offset-4 hover:text-volt">
            Check your jab now. The video stays on your phone.
          </Link>
        </div>
      </section>

      <section aria-labelledby="app" className="bg-mist">
        <div className={`${wrap} flex flex-col gap-8 py-12 md:gap-10 md:py-16`}>
          <div className="flex flex-col gap-4">
            <h2 id="app" className={h2}>
              Your training, one app.
            </h2>
            <p className={`${lead} text-ink-soft`}>Follow your coach’s plan, run every round on the timer, and watch the numbers move.</p>
          </div>
          {/* A swipe row on phones: focusable so a keyboard can scroll it. */}
          <ul tabIndex={0} aria-label="App screens" className="-mx-4 m-0 flex list-none snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-3 md:items-start md:gap-10 md:overflow-visible md:px-0">
            {screens.map((s, i) => (
              <li key={s.src} className="flex w-[56%] flex-none snap-center flex-col gap-4 md:w-auto">
                {/* The side phones sit lower; the middle one keeps the same total height, so the captions line up. */}
                <PhoneShot src={s.src} alt={s.alt} className={`mx-auto w-full max-w-[320px] ${i === 1 ? 'md:mb-16' : 'md:mt-16'}`} />
                <div className="mx-auto flex w-full max-w-[320px] flex-col gap-1">
                  <h3 className="m-0 text-[20px] font-semibold">{s.title}</h3>
                  <p className="m-0 text-[16px] leading-[1.5] text-ink-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[14px] text-muted">Example screens with sample data.</p>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-[400px]" />}>
        <Sections />
      </Suspense>
      <ForCoaches />
    </main>
  );
}
