import Link from 'next/link';

// The public site footer (C-Landing). Only pages that exist.
const columns: [string, [string, string][]][] = [
  ['Learn', [['/learn/boxing', 'Boxing'], ['/learn/sc', 'Strength & Conditioning'], ['/learn/gym', 'Gym & Fitness'], ['/exercises', 'Exercises'], ['/form-check', 'Form check'], ['/nutrition', 'Nutrition'], ['/programs', 'Programs']]],
  ['FitSphere', [['/about', 'About'], ['/coaches', 'Coaches'], ['/for-coaches', 'For coaches'], ['/help', 'Help']]],
  ['Legal', [['/legal/privacy', 'Privacy policy'], ['/legal/terms', 'Terms of use']]],
];

export function PublicFooter() {
  return (
    <footer className="closing bg-ink text-paper">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 pb-8 pt-16 md:grid-cols-4 md:pt-20">
        <div className="col-span-2 flex flex-col gap-5 md:col-span-1">
          <p className="m-0 max-w-[30ch] text-[18px] leading-[1.45] text-mist">Boxing, strength and conditioning, and gym training, with plans from real coaches.</p>
          <Link href="/start" className="draw self-start pb-0.5 text-[16px] font-semibold text-volt hover:text-volt">
            Start training free →
          </Link>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title} className="flex flex-col gap-3 text-[15px]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-faint">{title}</span>
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="draw self-start text-mist hover:text-paper">
                {label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      {/* Licensed stand-in photographs; replace with FitSphere's own and drop the line. */}
      <p className="wrap m-0 pb-6 text-[12px] text-faint">
        Photos: “A trainer observes a busy boxing class” and “Strength training session” by Shixart1985, CC BY 2.0, via Wikimedia Commons.
      </p>
      <div aria-hidden="true" className="wrap overflow-hidden">
        {/* Decoration, drawn as SVG so it is not read as text. */}
        <svg viewBox="0 0 1000 205" className="block w-full fill-ink-soft">
          <text x="0" y="200" textLength="1000" lengthAdjust="spacingAndGlyphs" className="font-display text-[262px] uppercase">
            FITSPHERE
          </text>
        </svg>
      </div>
    </footer>
  );
}
