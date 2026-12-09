import Link from 'next/link';

// The public site footer (C-Landing). Only pages that exist.
const columns: [string, [string, string][]][] = [
  ['Learn', [['/learn/boxing', 'Boxing'], ['/learn/sc', 'Strength & Conditioning'], ['/learn/gym', 'Gym & Fitness'], ['/exercises', 'Exercises'], ['/form-check', 'Form check'], ['/nutrition', 'Nutrition'], ['/programs', 'Programs']]],
  ['FitSphere', [['/about', 'About'], ['/coaches', 'Coaches'], ['/for-coaches', 'For coaches'], ['/help', 'Help']]],
  ['Legal', [['/legal/privacy', 'Privacy policy'], ['/legal/terms', 'Terms of use']]],
];

export function PublicFooter() {
  return (
    <footer className="border-t border-line-strong">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-4 md:px-10">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <span className="font-display text-[28px] uppercase leading-none">FitSphere</span>
          <p className="m-0 hidden max-w-[30ch] text-[14px] text-muted md:block">Boxing, strength and conditioning, and gym training, with plans from real coaches.</p>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title} className="flex flex-col gap-3 text-[14px] font-medium">
            <span>{title}</span>
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="text-muted hover:text-ink">
                {label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
    </footer>
  );
}
