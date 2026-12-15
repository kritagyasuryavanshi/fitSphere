import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense, type CSSProperties } from 'react';
import { MomentLoader } from '@/components/moment-loader';
import { PhoneShot } from '@/components/phone-shot';
import { eyebrow, h2, lead } from '@/components/type';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer } from '@/lib/viewer';
import { ApplyForm } from './apply-form';

export const metadata: Metadata = { title: 'App for boxing and gym coaches · FitSphere', description: 'Build a program, share one invite link, and see who trained. Tools for boxing, strength and gym coaches.' };

// Real coach screens from e2e/app-shots.spec.ts, labelled as examples.
const tools = [
  {
    title: 'Build',
    text: 'Weeks, sessions and exercises from the reviewed library, for boxing, S&C or the gym, or a mix. Rounds, sets and your cue for each drill.',
    src: '/images/app/coach-builder.jpg',
    alt: 'The program builder: week 1, day 1, Jab and footwork, with three drills you can edit, move or remove',
  },
  {
    title: 'Share',
    text: 'One invite link per program. Send it on WhatsApp, see each person who joins, and turn the link off when the group is full.',
    src: '/images/app/coach-invite.jpg',
    alt: 'The invite screen: the program link with Copy link and Share on WhatsApp, and the 4 athletes who joined',
  },
  {
    title: 'See',
    text: 'Who trained, what they logged, and who needs a word from you. Missed sessions and very hard weeks come to the top.',
    src: '/images/app/coach-roster.jpg',
    alt: 'The coach screen: 4 active athletes, 41% average adherence, and Ravi flagged for 3 missed sessions',
  },
];

// Words from the tools above, for the dealt marquee-row moment. Nothing here is a client or a logo.
const programWords = [
  'Week 1, day 1',
  'Jab and footwork',
  'Rounds and rest',
  'Sets and reps',
  'Your cue',
  'YouTube demo',
  'Invite link',
  'WhatsApp',
  'Who trained',
  'Missed sessions',
  'Hard weeks',
];

// The kit tokens the marquee's CSS reads, mapped to FitSphere's.
const marqueeVars = {
  '--s-3': '12px',
  '--s-4': '16px',
  '--t-lead': 'clamp(28px, 3vw, 40px)',
  '--font-display': 'var(--font-display)',
  '--muted': 'var(--color-ink)',
} as CSSProperties;

// The hero is the window less the 65px sticky header; every later section is one window tall, so each starts on a
// whole screen. On a phone a section grows with what it holds.
const screen = 'flex flex-col justify-center py-16 md:py-24';
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

const steps = [
  'You write the lesson and link your YouTube video.',
  'A second coach checks technique and safety.',
  'It goes live with your name on it. Nobody approves their own lesson.',
];

// The apply box depends on who is looking: a guest, an applicant, a coach, or someone who can apply.
async function Apply() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[16px] text-ink-soft">
          Log in or join first, so an approval can turn on coach tools for your account.
        </p>
        <Link href="/sign-in" className={`${buttonClass({ variant: 'volt' })} self-start`}>
          Log in or join to apply
        </Link>
      </div>
    );
  }
  // Applying needs a finished sign-up; say so before the person fills in the form.
  if (viewer.nextStep) {
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[16px] text-ink-soft">Finish signing up first. It takes two short steps.</p>
        <Link href={viewer.nextStep} className={`${buttonClass({ variant: 'volt' })} self-start`}>
          Finish signing up
        </Link>
      </div>
    );
  }
  if (viewer.roles.includes('coach')) {
    return (
      <Link href="/coach" className={`${buttonClass({ variant: 'volt' })} self-start`}>
        Open your coach tools
      </Link>
    );
  }
  const supabase = await supabaseServer();
  const [{ data: pending }, { data: sports }] = await Promise.all([
    supabase
      .from('coach_applications')
      .select('id')
      .eq('user_id', viewer.userId)
      .eq('status', 'pending')
      .maybeSingle(),
    supabase.from('categories').select('id, name').eq('is_live', true).order('sort'),
  ]);
  if (pending)
    return <p className="m-0 text-[16px] font-medium">Your application is with us. We reply by email.</p>;
  return <ApplyForm name={viewer.name} sports={sports ?? []} />;
}

export default function ForCoachesPage() {
  return (
    <main>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex min-h-[calc(100svh-65px)] flex-col justify-center py-12 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-6 md:col-span-6">
            <p className={`${eyebrow} animate-enter text-mist`}>
              1 invite link per program · boxing, S&amp;C, gym
            </p>
            <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">
              Coaching tools for <span className="text-volt">boxing and gym coaches.</span>
            </h1>
            <p className={`${lead} animate-enter text-mist [--d:160ms]`}>
              Build the plan, send one link on WhatsApp, and see who trained.
            </p>
            <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
              <a href="#apply" className={buttonClass({ variant: 'volt' })}>
                Apply to coach
              </a>
              <a href="#tools" className={buttonClass({ variant: 'ghost' })}>
                See the coach tools
              </a>
            </div>
          </div>
          <div className="zoom relative animate-enter overflow-hidden rounded-panel [--d:200ms] aspect-[2/1] md:col-span-6 md:aspect-auto md:h-[min(600px,calc(100svh-240px))]">
            <Image
              src="/images/coach-ring.jpg"
              alt="A coach leaning on the ring ropes"
              fill
              priority
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        </div>
      </section>

      <section id="tools" aria-labelledby="toolsh" className="bg-mist">
        <div className={`wrap ${screen} ${split} lg:content-center`}>
          <div className="flex flex-col gap-5 md:col-span-6">
            <p className={eyebrow}>The coach tools</p>
            <h2 id="toolsh" className={h2}>
              Coach tools: builder, invite link, roster
            </h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {tools.map((t, i) => (
                <li
                  key={t.title}
                  className="flex flex-col gap-1 border-t border-line-strong py-4 last:border-b"
                >
                  <strong className="text-[18px]">
                    {i + 1}. {t.title}
                  </strong>
                  <span className="text-[16px] leading-[1.5] text-ink-soft">{t.text}</span>
                </li>
              ))}
            </ol>
            <p className="m-0 text-[14px] text-muted">Example screens with sample data.</p>
          </div>
          {/* Phones: one readable screen at a time, swiped. Desktop keeps three across. */}
          <ul aria-label="Coach screens" tabIndex={0} className="m-0 -mx-4 flex list-none snap-x snap-mandatory items-end gap-3 overflow-x-auto px-4 pb-2 md:col-span-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 lg:gap-5">
            {tools.map((t) => (
              <li key={t.src} className="w-[70%] flex-none snap-center md:w-auto">
                <PhoneShot src={t.src} alt={t.alt} eager />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="program">
        <div className={`wrap ${screen} ${split} lg:content-center`}>
          <div className="flex min-w-0 flex-col gap-6 md:col-span-6">
            <p className={eyebrow}>A program</p>
            <h2 id="program" className={h2}>
              Program contents: rounds, sets and cues
            </h2>
            <p className={`${lead} text-ink-soft`}>
              Pick drills from the reviewed library, set rounds or sets, and add the cue you would shout from
              the corner.
            </p>
          </div>
          <div className="zoom relative aspect-[4/3] overflow-hidden rounded-panel md:col-span-6 md:aspect-auto md:h-[min(560px,calc(100vh-330px))]">
            <Image
              src="/images/coach-pads.webp"
              alt="A coach holds focus pads while a boxer throws a punch"
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover"
            />
          </div>
          {/* The dealt moment, marquee-row, mounts after this section hydrates. */}
          <div
            data-moment="marquee-row"
            data-moment-opts='{"speed": 36}'
            className="uppercase md:col-span-12"
            style={marqueeVars}
          >
            <ul className="mo-mq__track">
              {programWords.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
          <MomentLoader />
        </div>
      </section>

      <section aria-labelledby="rules" className="bg-ink text-paper">
        <div className={`wrap ${screen} ${split} lg:content-center`}>
          <div className="flex flex-col gap-6 md:col-span-6">
            <p className={`${eyebrow} text-mist`}>Review</p>
            <h2 id="rules" className={h2}>
              Lesson review by a second coach
            </h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {steps.map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-6 border-t border-ink-soft py-5 last:border-b"
                >
                  <span
                    aria-hidden="true"
                    className="w-12 flex-none font-display text-[64px] leading-[0.85] text-volt"
                  >
                    {i + 1}
                  </span>
                  <span className="text-[20px] leading-[1.45]">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="zoom relative aspect-[4/3] overflow-hidden rounded-panel md:col-span-6 md:aspect-auto md:h-[min(640px,calc(100vh-160px))]">
            <Image
              src="/images/heavybag.jpg"
              alt="A boxer working the heavy bag in a gym"
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section id="apply" aria-labelledby="applyh" className="scroll-mt-24 bg-volt">
        <div className={`wrap ${screen} ${split} lg:content-center`}>
          <div className="flex flex-col gap-5 md:col-span-6">
            <p className={eyebrow.replace('before:bg-volt', 'before:bg-ink')}>Founding coaches</p>
            <h2 id="applyh" className={h2}>
              The founding coach application
            </h2>
            <p className={`${lead} text-ink`}>
              We are starting with a few founding coaches in boxing, S&amp;C and the gym. Tell us how you
              coach today.
            </p>
            {/* Decoration only: hidden on phones so the form follows the intro. */}
            <div className="zoom relative hidden aspect-[2/1] overflow-hidden rounded-panel md:block">
              <Image
                src="/images/gloves-black.jpg"
                alt="A pair of black boxing gloves"
                fill
                sizes="(min-width: 768px) 55vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
          <div className="rounded-panel bg-paper p-6 md:col-span-6 md:p-10">
            <Suspense fallback={null}>
              <Apply />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  );
}
