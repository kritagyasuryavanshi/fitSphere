import { formatInr } from '@fitsphere/core';
import type { Database } from '@fitsphere/db';
import { Tag } from '@fitsphere/ui';
import Link from 'next/link';
import { ShortlistButton } from '@/app/(public)/coaches/shortlist-button';

export type FoundCoach = Database['public']['Functions']['find_coaches']['Returns'][number];

/** The first letter of a name, for a monogram where there is no photo. */
export function initial(name: string) {
  return (name.trim()[0] ?? '?').toUpperCase();
}

/** One coach in Find a coach and in Your coaching. shortlist: null hides the button (the coach's own card). */
export function CoachCard({ c, shortlist }: { c: FoundCoach; shortlist: { on: boolean; signedIn: boolean } | null }) {
  const where = [c.formats.map((x) => (x === 'in_person' ? 'In person' : 'Online')).join(' · '), c.coach_city, c.years ? `${c.years} years` : ''].filter(Boolean).join(' · ');
  return (
    <li className="flex flex-col gap-4 lift rounded-card border border-line bg-paper p-5 hover:border-line-strong">
      <div className="flex items-start gap-4">
        <span aria-hidden="true" className="flex size-14 flex-none items-center justify-center rounded-full bg-ink font-display text-[26px] text-volt">
          {initial(c.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <Link href={`/coaches/${c.coach_id}`} className="flex min-h-11 items-center text-[22px] font-semibold leading-tight">
            {c.name}
          </Link>
          <p className="m-0 text-[14px] text-muted">{where}</p>
        </div>
      </div>
      <p className="m-0 text-[16px] leading-[1.45]">{c.headline}</p>
      <div className="flex flex-wrap gap-2">
        {c.checked ? <Tag variant="success">Credentials checked</Tag> : <Tag variant="outline">Credentials self-reported</Tag>}
        {c.specialties.map((s) => (
          <Tag key={s} variant="outline">
            {s}
          </Tag>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="m-0 flex flex-col">
          {c.from_paise !== null ? <span className="text-[17px] font-semibold">From {formatInr(c.from_paise)}/month</span> : null}
          <span className="text-[14px] text-muted">
            {c.review_count ? `★ ${Number(c.rating).toFixed(1)} (${c.review_count} verified ${c.review_count === 1 ? 'review' : 'reviews'})` : 'No reviews yet'}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* The name is a link but reads as a heading; this says it outright. */}
          <Link href={`/coaches/${c.coach_id}`} className="flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4">
            View profile<span className="sr-only">: {c.name}</span> →
          </Link>
          {shortlist ? <ShortlistButton coachId={c.coach_id} on={shortlist.on} signedIn={shortlist.signedIn} name={c.name} /> : null}
        </div>
      </div>
    </li>
  );
}
