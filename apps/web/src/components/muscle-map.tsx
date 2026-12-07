// A front and back body outline with the worked muscles filled: main muscle solid, the rest lighter.
// Ids match public.muscles. Plain SVG, no client code.

type Shape = { cx: number; cy: number; rx: number; ry: number; rotate?: number };
type View = 'front' | 'back';

// Each muscle's shapes per view; every shape is mirrored to the other side of the body (x -> 100 - x).
const regions: Record<string, Partial<Record<View, Shape[]>>> = {
  upper_chest: { front: [{ cx: 41, cy: 43, rx: 8, ry: 3.5 }] },
  chest: { front: [{ cx: 41, cy: 50, rx: 8.5, ry: 6 }] },
  front_shoulders: { front: [{ cx: 30, cy: 41, rx: 5.5, ry: 6 }] },
  side_shoulders: { front: [{ cx: 25.5, cy: 44, rx: 3, ry: 6 }], back: [{ cx: 25.5, cy: 44, rx: 3, ry: 6 }] },
  rear_shoulders: { back: [{ cx: 30, cy: 41, rx: 5.5, ry: 6 }] },
  biceps: { front: [{ cx: 24, cy: 60, rx: 4, ry: 9 }] },
  triceps: { back: [{ cx: 24, cy: 60, rx: 4, ry: 9 }] },
  forearms: { front: [{ cx: 21.5, cy: 82, rx: 3.5, ry: 10, rotate: 8 }], back: [{ cx: 21.5, cy: 82, rx: 3.5, ry: 10, rotate: 8 }] },
  abs: { front: [{ cx: 46.5, cy: 74, rx: 3.5, ry: 15 }] },
  obliques: { front: [{ cx: 38, cy: 75, rx: 3.5, ry: 11 }] },
  upper_back: { back: [{ cx: 43, cy: 45, rx: 7.5, ry: 7, rotate: -20 }] },
  lats: { back: [{ cx: 39, cy: 62, rx: 6, ry: 12, rotate: 12 }] },
  lower_back: { back: [{ cx: 46, cy: 84, rx: 3.5, ry: 8 }] },
  glutes: { back: [{ cx: 43, cy: 104, rx: 7.5, ry: 8 }] },
  quads: { front: [{ cx: 42, cy: 126, rx: 6.5, ry: 18 }] },
  hamstrings: { back: [{ cx: 42, cy: 130, rx: 6, ry: 16 }] },
  calves: { back: [{ cx: 42, cy: 166, rx: 4.5, ry: 11 }], front: [{ cx: 42.5, cy: 168, rx: 3, ry: 10 }] },
};

function Outline() {
  return (
    <g className="fill-mist stroke-line-strong" strokeWidth={0.8}>
      <circle cx={50} cy={14} r={8.5} />
      <rect x={46} y={22} width={8} height={8} rx={2} />
      <path d="M30 32 Q50 27 70 32 L72 48 Q66 78 66 96 L34 96 Q34 78 28 48 Z" />
      <path d="M28 34 Q20 38 20 50 L17 92 L23 94 L28 62 L31 44 Z" />
      <path d="M72 34 Q80 38 80 50 L83 92 L77 94 L72 62 L69 44 Z" />
      <path d="M34 94 L66 94 L66 108 L58 182 L51 182 L50 112 L49 182 L42 182 L34 108 Z" />
    </g>
  );
}

function Body({ view, primary, secondary, bare }: { view: View; primary: Set<string>; secondary: Set<string>; bare?: boolean }) {
  const shapes = Object.entries(regions).flatMap(([id, r]) =>
    (r[view] ?? []).flatMap((s, i) => {
      const tone = primary.has(id) ? 'fill-volt stroke-ink' : secondary.has(id) ? 'fill-volt/45 stroke-ink/40' : 'fill-line stroke-line-strong';
      return [s, { ...s, cx: 100 - s.cx, rotate: s.rotate ? -s.rotate : undefined }].map((m, side) => (
        <ellipse
          key={`${id}-${i}-${side}`}
          cx={m.cx}
          cy={m.cy}
          rx={m.rx}
          ry={m.ry}
          transform={m.rotate ? `rotate(${m.rotate} ${m.cx} ${m.cy})` : undefined}
          className={tone}
          strokeWidth={0.6}
        />
      ));
    }),
  );
  return (
    <figure className={`m-0 flex flex-col items-center gap-1${bare ? ' h-full' : ''}`}>
      <svg viewBox="0 0 100 190" className={bare ? 'h-full w-auto' : 'h-auto w-full max-w-[160px]'} aria-hidden="true">
        <Outline />
        {shapes}
      </svg>
      {bare ? null : <figcaption className="text-[13px] text-muted">{view === 'front' ? 'Front' : 'Back'}</figcaption>}
    </figure>
  );
}

function viewsFor(muscles: { id: string }[]): View[] {
  return muscles.some((m) => regions[m.id]?.back) && !muscles.some((m) => regions[m.id]?.front) ? ['back', 'front'] : ['front', 'back'];
}

/** The two bodies alone, for a library tile picture. Decorative: the tile names the muscles in text. */
export function MuscleThumb({ muscles }: { muscles: { id: string; primary: boolean }[] }) {
  const primary = new Set(muscles.filter((m) => m.primary).map((m) => m.id));
  const secondary = new Set(muscles.filter((m) => !m.primary).map((m) => m.id));
  return (
    <div aria-hidden="true" className="flex h-full items-center justify-center gap-2 py-6">
      {viewsFor(muscles).map((v) => (
        <Body key={v} view={v} primary={primary} secondary={secondary} bare />
      ))}
    </div>
  );
}

/** muscles: worked muscles in order, the main one first. */
export function MuscleMap({ muscles }: { muscles: { id: string; name: string; primary: boolean }[] }) {
  const primary = new Set(muscles.filter((m) => m.primary).map((m) => m.id));
  const secondary = new Set(muscles.filter((m) => !m.primary).map((m) => m.id));
  const views = viewsFor(muscles);
  const main = muscles.filter((m) => m.primary);
  const other = muscles.filter((m) => !m.primary);
  return (
    <div className="flex flex-col gap-4">
      <div role="img" aria-label={`Muscles worked: ${muscles.map((m) => m.name).join(', ')}`} className="grid grid-cols-2 gap-4 bg-paper p-4">
        {views.map((v) => (
          <Body key={v} view={v} primary={primary} secondary={secondary} />
        ))}
      </div>
      <dl className="m-0 grid gap-2 text-[15px]">
        {main.length ? (
          <div className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden="true" className="inline-block size-3 border border-ink bg-volt" />
              Main
            </dt>
            <dd className="m-0">{main.map((m) => m.name).join(', ')}</dd>
          </div>
        ) : null}
        {other.length ? (
          <div className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden="true" className="inline-block size-3 border border-ink/40 bg-volt/45" />
              Also works
            </dt>
            <dd className="m-0">{other.map((m) => m.name).join(', ')}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
