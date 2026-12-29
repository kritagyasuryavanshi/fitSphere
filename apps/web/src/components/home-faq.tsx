import Link from 'next/link';
import { h2 } from './type';

// Each answer says what the app does today. Keep in step with /help and the invite gate (M6-15).
const questions: [string, string][] = [
  ['Is FitSphere free?', 'Yes. The lessons, the exercise list, the beginner plans and the form check cost nothing.'],
  ['Do I need an account?', 'Not to look around. You can read lessons, look up exercises, read a plan and check your form without one. You need an account to follow a plan and log your sessions. During the beta, accounts are by invite only, for adults 18 and over.'],
  ['I have never trained before. Where do I start?', 'Open a beginner plan. Each session tells you what to do, and links to a lesson for each move.'],
  ['Do I need a coach?', 'No. The beginner plans work without one. If you have a coach who uses FitSphere, their invite link adds their program to your account.'],
  ['Can I hire a coach here?', 'Not yet. During the beta you can browse the few coaches who are live and shortlist them. Hiring is closed during the beta.'],
  ['Does my form check video get uploaded?', 'No. Your phone reads the video itself, and the video stays on your phone.'],
];

export function HomeFaq() {
  return (
    <section aria-labelledby="faq">
      <div className="wrap grid gap-8 py-16 md:grid-cols-12 md:gap-6 md:py-20">
        <h2 id="faq" className={`${h2} md:col-span-5`}>
          New here? Common questions
        </h2>
        <div className="flex flex-col md:col-span-7">
          {questions.map(([q, a]) => (
            <details key={q} className="border-t border-line py-4">
              <summary className="cursor-pointer text-[18px] font-semibold">{q}</summary>
              <p className="m-0 pt-2 text-[16px] leading-[1.6] text-ink-soft">{a}</p>
            </details>
          ))}
          <Link href="/help" className="border-t border-line pt-5 text-[16px] font-semibold underline underline-offset-4">
            More help
          </Link>
        </div>
      </div>
    </section>
  );
}
