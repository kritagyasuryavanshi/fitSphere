import Link from 'next/link';
import { itemNoun } from '@/lib/content';
import { sportPitch } from '@/lib/sports';

export type SportPath = { id: string; name: string; tagline: string; count: number };

// Flat Fight Camp fields, in turn: black, volt, mist.
const tones = ['bg-ink text-paper hover:text-paper', 'bg-volt text-ink hover:text-ink', 'bg-mist text-ink hover:text-ink'];

/** One equal tile per live sport, its real count large, and the sports still to come named as planned. */
export function SportPaths({ paths, planned }: { paths: SportPath[]; planned: string[] }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="-mx-4 m-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {paths.map((p, i) => (
          <li key={p.id} className="w-[80%] flex-none snap-start md:w-auto">
            <Link
              href={`/learn/${p.id}`}
              className={`group flex h-full min-h-[230px] flex-col gap-3 p-6 transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none md:min-h-[340px] md:p-8 ${tones[i % tones.length]}`}
            >
              <span className="font-display text-[32px] uppercase leading-none md:text-[40px]">{p.name}</span>
              <span className="max-w-[36ch] text-[16px] leading-[1.5] opacity-80">{sportPitch[p.id] ?? p.tagline}</span>
              <span className="mt-auto flex items-end justify-between gap-4">
                {p.count ? (
                  <span className="flex items-baseline gap-2">
                    <span className="font-display text-[72px] leading-[0.85] md:text-[96px]">{p.count}</span>{' '}
                    <span className="text-[16px] font-medium">{itemNoun(p.id, p.count)}</span>
                  </span>
                ) : (
                  <span className="text-[16px] font-medium">Open the library</span>
                )}
                <span aria-hidden="true" className="text-[32px] leading-none transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {planned.length ? <p className="m-0 text-[14px] text-muted">Planned, not on FitSphere yet: {planned.join(', ')}.</p> : null}
    </div>
  );
}
