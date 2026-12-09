import type { CSSProperties } from 'react';

// A front and back body with the worked muscles filled: the main muscle in red, the rest in volt.
// The art is one cached file, public/images/muscles.svg (MIT, from react-muscle-highlighter). Each <use> colours
// its parts through CSS variables, so a page of tiles does not repeat the paths. Plain SVG, no client code.

// Bright red for the main muscle; the danger token is a dark error red.
export const MAIN = '#e5142a';

type View = 'front' | 'back';
type Worked = { id: string; primary: boolean };

// public.muscles ids -> the art's parts in each view.
const parts: Record<string, Partial<Record<View, string[]>>> = {
  upper_chest: { front: ['chest'] },
  chest: { front: ['chest'] },
  front_shoulders: { front: ['deltoids'] },
  side_shoulders: { front: ['deltoids'], back: ['deltoids'] },
  rear_shoulders: { back: ['deltoids'] },
  biceps: { front: ['biceps'] },
  triceps: { front: ['triceps'], back: ['triceps'] },
  forearms: { front: ['forearm'], back: ['forearm'] },
  abs: { front: ['abs'] },
  obliques: { front: ['obliques'] },
  upper_back: { back: ['trapezius'] },
  lats: { back: ['upper-back'] },
  lower_back: { back: ['lower-back'] },
  glutes: { back: ['gluteal'] },
  quads: { front: ['quadriceps'] },
  hamstrings: { back: ['hamstring'] },
  calves: { front: ['calves'], back: ['calves'] },
};

/** The CSS variables that colour one view: main muscles in red, the others in volt. Main wins a shared part. */
export function musclesVars(view: View, muscles: Worked[]): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const m of [...muscles].sort((a, b) => Number(a.primary) - Number(b.primary)))
    for (const part of parts[m.id]?.[view] ?? []) vars[`--${part}`] = m.primary ? MAIN : 'var(--color-volt)';
  return vars;
}

/** Back first only when every worked muscle shows on the back alone. */
export function viewsFor(muscles: { id: string }[]): View[] {
  return muscles.length && muscles.every((m) => parts[m.id]?.back && !parts[m.id]?.front) ? ['back', 'front'] : ['front', 'back'];
}

function Body({ view, muscles, bare }: { view: View; muscles: Worked[]; bare?: boolean }) {
  return (
    <figure className={`m-0 flex flex-col items-center gap-1${bare ? ' h-full' : ''}`}>
      <svg viewBox="0 0 628 1225" className={bare ? 'h-full w-auto' : 'h-auto w-full max-w-[160px]'} aria-hidden="true">
        <use href={`/images/muscles.svg#${view}`} width={628} height={1225} style={musclesVars(view, muscles) as CSSProperties} />
      </svg>
      {bare ? null : <figcaption className="text-[13px] text-muted">{view === 'front' ? 'Front' : 'Back'}</figcaption>}
    </figure>
  );
}

/** The two bodies alone, for a library tile picture. Decorative: the tile names the muscles in text. */
export function MuscleThumb({ muscles }: { muscles: Worked[] }) {
  return (
    <div aria-hidden="true" className="flex h-full items-center justify-center gap-3 py-3">
      {viewsFor(muscles).map((v) => (
        <Body key={v} view={v} muscles={muscles} bare />
      ))}
    </div>
  );
}

/** The key for a grid of muscle-map tiles: the tiles themselves carry no text for the two colours. */
export function MuscleKey() {
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] text-muted">
      Muscle maps:
      <span className="flex items-center gap-2 text-ink">
        <span aria-hidden="true" className="inline-block size-3 bg-[#e5142a]" />
        Main muscle
      </span>
      <span className="flex items-center gap-2 text-ink">
        <span aria-hidden="true" className="inline-block size-3 border border-ink/40 bg-volt" />
        Also works
      </span>
    </p>
  );
}

/** muscles: worked muscles in order, the main one first. */
export function MuscleMap({ muscles }: { muscles: { id: string; name: string; primary: boolean }[] }) {
  const main = muscles.filter((m) => m.primary);
  const other = muscles.filter((m) => !m.primary);
  return (
    <div className="flex flex-col gap-4">
      <div role="img" aria-label={`Muscles worked: ${muscles.map((m) => m.name).join(', ')}`} className="grid grid-cols-2 gap-4 bg-paper p-4">
        {viewsFor(muscles).map((v) => (
          <Body key={v} view={v} muscles={muscles} />
        ))}
      </div>
      <dl className="m-0 grid gap-2 text-[15px]">
        {main.length ? (
          <div className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden="true" className="inline-block size-3 bg-[#e5142a]" />
              Main
            </dt>
            <dd className="m-0">{main.map((m) => m.name).join(', ')}</dd>
          </div>
        ) : null}
        {other.length ? (
          <div className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden="true" className="inline-block size-3 border border-ink/40 bg-volt" />
              Also works
            </dt>
            <dd className="m-0">{other.map((m) => m.name).join(', ')}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
