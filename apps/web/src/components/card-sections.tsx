export type CardNote = { kind: 'cue' | 'drill' | 'easier' | 'harder'; position: number; title: string | null; body: string };
export type CardFault = { position: number; name: string; looks_like: string; cue: string; fix: string; check_id: string | null };

// The card text reads "Easier: jab at half speed"; on its own line it needs a capital.
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-6">
      <h2 className="m-0 text-[20px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

/**
 * A movement card's coaching: key cues, common faults (what it looks like, the cue, how to fix it), drills, and the
 * easier and harder versions. The lesson page and the review page both render this, so a reviewer approves exactly
 * what athletes see.
 */
export function CardSections({ notes, faults }: { notes: CardNote[]; faults: CardFault[] }) {
  const of = (kind: CardNote['kind']) => notes.filter((n) => n.kind === kind).sort((a, b) => a.position - b.position);
  const cues = of('cue');
  const drills = of('drill');
  const easier = of('easier')[0];
  const harder = of('harder')[0];
  const sorted = [...faults].sort((a, b) => a.position - b.position);

  return (
    <>
      {cues.length ? (
        <Section title="Key cues">
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {cues.map((c) => (
              <li key={c.position} className="flex items-start gap-3 text-[17px] font-medium leading-[1.4]">
                <span aria-hidden="true" className="mt-1.5 size-2.5 flex-none rounded-full bg-volt ring-2 ring-ink" />
                {c.body}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {sorted.length ? (
        <Section title="Common faults">
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {sorted.map((f) => (
              <li key={f.position} className="bg-mist rounded-card">
                {/* The name and the cue show at a glance; the detail opens on tap, so five faults do not bury the drills. */}
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                    <span className="flex flex-col gap-1">
                      <h3 className="m-0 text-[18px] font-semibold">{f.name}</h3>
                      <span className="text-[15px] font-semibold">Cue: {f.cue}</span>
                    </span>
                    <span aria-hidden="true" className="text-[18px] transition-transform group-open:rotate-180">⌄</span>
                  </summary>
                  <dl className="m-0 grid gap-3 px-5 pb-5 text-[15px] leading-[1.5] sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <dt className="font-medium text-muted">What it looks like</dt>
                    <dd className="m-0">{f.looks_like}</dd>
                    <dt className="font-medium text-muted">How to fix</dt>
                    <dd className="m-0">{f.fix}</dd>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {drills.length ? (
        <Section title="Drills">
          <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[16px] leading-[1.5]">
            {drills.map((d) => (
              <li key={d.position}>
                {d.title ? <span className="font-semibold">{d.title}: </span> : null}
                {d.body}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {easier || harder ? (
        <Section title="Make it easier or harder">
          <div className="grid gap-px bg-line sm:grid-cols-2">
            {easier ? (
              <p className="m-0 flex flex-col gap-1 bg-paper p-4 text-[15px] leading-[1.45]">
                <span className="font-semibold">Easier</span>
                {cap(easier.body)}
              </p>
            ) : null}
            {harder ? (
              <p className="m-0 flex flex-col gap-1 bg-paper p-4 text-[15px] leading-[1.45]">
                <span className="font-semibold">Harder</span>
                {cap(harder.body)}
              </p>
            ) : null}
          </div>
        </Section>
      ) : null}
    </>
  );
}
