import Link from 'next/link';

// The public site footer (C-Landing). Only pages that exist.
const columns: [string, [string, string][]][] = [
  ['Learn', [['/learn/boxing', 'Boxing'], ['/learn/sc', 'Strength & Conditioning'], ['/learn/gym', 'Gym & Fitness'], ['/exercises', 'Exercises'], ['/exercises/body', '3D body'], ['/form-check', 'Form check'], ['/nutrition', 'Food'], ['/programs', 'Programs']]],
  ['FitSphere', [['/about', 'About'], ['/coaches', 'Coaches'], ['/for-coaches', 'For coaches'], ['/help', 'Help']]],
  ['Legal', [['/legal/privacy', 'Privacy policy'], ['/legal/terms', 'Terms of use']]],
];

export function PublicFooter() {
  return (
    <footer className="closing bg-ink text-paper">
      <div className="wrap flex flex-col justify-between gap-10 pt-16 md:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-5 md:col-span-1">
            <p className="m-0 max-w-[30ch] text-[18px] leading-[1.45] text-mist">Boxing, strength and conditioning, and gym training, step by step.</p>
            <Link href="/start" className="flex min-h-11 items-center self-start text-[16px] font-semibold text-volt">
              <span className="draw pb-0.5">Start training free →</span>
            </Link>
          </div>
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title} className="flex min-w-0 flex-col text-[15px] [overflow-wrap:anywhere]">
              <span className="pb-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-faint">{title}</span>
              {links.map(([href, label]) => (
                <Link key={href} href={href} className="flex min-h-11 items-center self-start text-mist hover:text-paper">
                  <span className="draw">{label}</span>
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-6 overflow-hidden">
          {/* Licensed stand-in photographs; replace with FitSphere's own and drop the line. */}
          <p className="m-0 text-[12px] text-faint">Photos: “Picture of boxing session” by James Moore200, CC BY-SA 4.0, and “Woman standing in front of a dumbbell rack doing bicep curls” by Shixart1985, CC BY 2.0, via Wikimedia Commons. 3D body: edited from Z-Anatomy, the open source atlas of anatomy (CC BY-SA 4.0), and BodyParts3D, The Database Center for Life Science (CC BY-SA 2.1 Japan). Our edit is under CC BY-SA 4.0.</p>
          {/* Decoration, drawn as SVG so it is not read as text. */}
          <svg aria-hidden="true" viewBox="0 0 1000 205" className="block w-full max-w-[880px] fill-ink-soft">
            <text x="0" y="200" textLength="1000" lengthAdjust="spacingAndGlyphs" className="font-display text-[262px] uppercase">
              FITSPHERE
            </text>
          </svg>
        </div>
      </div>
    </footer>
  );
}
