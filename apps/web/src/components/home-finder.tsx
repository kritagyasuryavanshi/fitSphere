import Link from 'next/link';
import { Icon, type IconName } from './layout/icons';
import { h2, lead } from './type';
import { exercises } from '@/lib/exercises';

// Everything a visitor can open without an account, named by what they want to do, not by the page's name.
const tasks: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: '/start', icon: 'calendar', title: 'Start a beginner plan', text: 'A free week-by-week plan for boxing, strength or the gym.' },
  { href: '/learn', icon: 'play', title: 'Learn a move', text: 'Lessons with steps, common mistakes and safety notes.' },
  { href: '/exercises', icon: 'dumbbell', title: 'Look up an exercise', text: `${exercises().length} exercises, with steps and the muscles they work.` },
  { href: '/form-check', icon: 'camera', title: 'Check your form', text: 'Film a set and get feedback. The video stays on your phone.' },
  { href: '/nutrition', icon: 'bars', title: 'Eat for training', text: 'Simple food guides, and protein and water calculators.' },
  { href: '/programs', icon: 'user', title: 'Browse programs', text: 'Plans made by coaches. Got an invite link from your coach? Open it to join.' },
];

const popular: [string, string][] = [
  ['Chest workout', '/search?q=chest+workout'],
  ['Dumbbell exercises', '/search?q=dumbbell'],
  ['Pick a muscle on the 3D body', '/exercises/body'],
];

/** The home page's directory: a search box and six starting points. */
export function HomeFinder() {
  return (
    <section id="find" aria-labelledby="find-h" className="scroll-mt-16 bg-mist">
      <div className="wrap flex flex-col gap-8 py-14 md:py-20">
        <div className="flex flex-col gap-4">
          <h2 id="find-h" className={h2}>
            What do you want to do?
          </h2>
          <p className={`${lead} text-ink-soft`}>Look around for free. You need an account only to follow a plan or join a coach.</p>
        </div>
        <form action="/search" role="search" className="flex max-w-[640px] gap-2">
          <label htmlFor="home-q" className="sr-only">
            Search lessons and exercises
          </label>
          <input id="home-q" name="q" type="search" maxLength={200} placeholder="Try jab, squat or plank" className="min-h-12 min-w-0 flex-1 rounded-pill border border-line-strong bg-paper px-5 text-[16px]" />
          <button type="submit" className="min-h-12 rounded-pill bg-ink px-6 text-[16px] font-medium text-paper">
            Search
          </button>
        </form>
        <ul aria-label="Popular searches" className="m-0 -mt-4 flex list-none flex-wrap gap-2 p-0">
          {popular.map(([label, href]) => (
            <li key={href}>
              <Link href={href} className="inline-flex min-h-11 items-center rounded-pill border border-line-strong bg-paper px-4 text-[15px] font-medium hover:text-ink">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {tasks.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="lift flex h-full items-center gap-4 rounded-card border border-line bg-paper p-4 hover:text-ink md:p-6">
                <span className="flex size-12 flex-none items-center justify-center rounded-pill bg-volt">
                  <Icon name={t.icon} />
                </span>
                <span className="flex flex-col gap-1">
                  <strong className="text-[18px] font-semibold leading-tight">{t.title}</strong>
                  <span className="text-[15px] leading-[1.4] text-ink-soft">{t.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
