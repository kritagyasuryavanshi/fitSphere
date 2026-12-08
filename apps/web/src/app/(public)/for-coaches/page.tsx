import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { PhoneShot } from '@/components/phone-shot';
import { h2, lead } from '@/components/type';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer } from '@/lib/viewer';
import { ApplyForm } from './apply-form';

export const metadata: Metadata = { title: 'Coach with FitSphere' };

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

const steps = ['You write the lesson and link your YouTube video.', 'A second coach checks technique and safety.', 'It goes live with your name on it. Nobody approves their own lesson.'];

// The apply box depends on who is looking: a guest, an applicant, a coach, or someone who can apply.
async function Apply() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[16px] text-ink-soft">Log in or join first, so an approval can turn on coach tools for your account.</p>
        <Link href="/sign-in" className={`${buttonClass()} self-start`}>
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
        <Link href={viewer.nextStep} className={`${buttonClass()} self-start`}>
          Finish signing up
        </Link>
      </div>
    );
  }
  if (viewer.roles.includes('coach')) {
    return (
      <Link href="/coach" className={`${buttonClass()} self-start`}>
        Open your coach tools
      </Link>
    );
  }
  const supabase = await supabaseServer();
  const [{ data: pending }, { data: sports }] = await Promise.all([
    supabase.from('coach_applications').select('id').eq('user_id', viewer.userId).eq('status', 'pending').maybeSingle(),
    supabase.from('categories').select('id, name').eq('is_live', true).order('sort'),
  ]);
  if (pending) return <p className="m-0 text-[16px] font-medium">Your application is with us. We reply by email.</p>;
  return <ApplyForm name={viewer.name} sports={sports ?? []} />;
}

export default function ForCoachesPage() {
  return (
    <>
      <section className="relative flex min-h-[420px] items-end overflow-hidden bg-ink md:min-h-[560px]">
        <Image src="/images/coach-ring.jpg" alt="Coach leaning on the ring ropes" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-black/45" />
        <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pb-12 text-paper md:px-10">
          <h1 className="m-0 max-w-[14ch] font-display text-[48px] font-normal uppercase leading-[0.95] md:text-[80px]">Your program. One link. Every session logged.</h1>
          <p className="m-0 text-[18px]">Build the plan, send one link on WhatsApp, and see who trained.</p>
          <a href="#apply" className={`${buttonClass({ variant: 'volt' })} self-start`}>
            Apply to coach
          </a>
        </div>
      </section>
      <main>
        <section aria-label="Coach tools" className="mx-auto flex w-full max-w-[1440px] flex-col gap-16 px-4 py-16 md:gap-24 md:px-10 md:py-24">
          {tools.map((t, i) => (
            <div key={t.title} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
              <div className={`flex flex-col gap-4 ${i % 2 ? 'md:order-2' : ''}`}>
                <h2 className={h2}>{t.title}</h2>
                <p className={`${lead} text-ink-soft`}>{t.text}</p>
              </div>
              <div className="flex justify-center bg-mist px-6 pt-10 md:pt-14">
                <PhoneShot src={t.src} alt={t.alt} className="-mb-1 w-[240px] rounded-b-none border-b-0 md:w-[300px]" />
              </div>
            </div>
          ))}
          <p className="m-0 text-[14px] text-muted">Example screens with sample data.</p>
        </section>

        <section aria-labelledby="rules" className="bg-ink text-paper">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 py-16 md:px-10">
            <h2 id="rules" className={h2}>
              How lessons go live
            </h2>
            <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step} className="flex flex-col gap-3 border-t border-ink-soft pt-5">
                  <span aria-hidden="true" className="font-display text-[72px] leading-[0.85] text-volt">
                    {i + 1}
                  </span>
                  <span className="text-[18px] leading-[1.5]">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="apply" aria-labelledby="applyh" className="bg-volt">
          <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-4 py-16 md:grid-cols-[1fr_2fr] md:px-10">
            <div className="flex flex-col gap-3">
              <h2 id="applyh" className={h2}>
                Apply
              </h2>
              <p className="m-0 text-[16px] text-ink">We are starting with a few founding coaches in boxing, S&amp;C and the gym. Tell us how you coach today.</p>
            </div>
            <div className="bg-paper p-6 md:p-8">
              <Suspense fallback={null}>
                <Apply />
              </Suspense>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
