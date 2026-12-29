import Link from 'next/link';

/** One tap to the invite page of each published program. The caller passes only the coach's own published ones. */
export function InviteLinks({ programs }: { programs: { id: string; title: string }[] }) {
  return (
    <ul aria-label="Invite athletes to" className="m-0 flex list-none flex-wrap gap-2 p-0">
      {programs.map((p) => (
        <li key={p.id}>
          <Link
            href={`/coach/programs/${p.id}/invite`}
            className="inline-flex min-h-11 items-center rounded-pill border border-line-strong bg-paper px-4 text-[15px] font-medium text-ink hover:border-ink hover:text-ink"
          >
            <span className="sr-only">Invite to </span>
            {p.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
