'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { musclesVars } from '@/components/muscle-map';
import { art, regions, zones, type MuscleOption } from './movements';

type Props = {
  options: MuscleOption[];
  picked: MuscleOption | undefined;
  onPick: (muscle: string | null) => void;
};

const exercisesFor = (name: string) => `/exercises?muscle=${encodeURIComponent(name)}`;
const hasMarker = (muscle: string) => !art[muscle] && [...zones.front, ...zones.back].some(([name]) => name === muscle);

/** The body, then every muscle by name. The list folds away after a choice, so the result sits right under the body. */
export function MusclePicker({ options, picked, onPick }: Props) {
  const [listOpen, setListOpen] = useState(true);

  const sections = [
    ...regions.map(([title, keys]) => ({ title, items: options.filter((o) => keys.includes(o.muscle)) })),
    { title: 'More names', items: options.filter((o) => !regions.some(([, keys]) => keys.includes(o.muscle))) },
  ].filter((section) => section.items.length);

  function pick(muscle: string) {
    onPick(muscle);
    setListOpen(false);
    // The pressed button may be gone with the list, so take the keyboard to the result.
    requestAnimationFrame(() => document.getElementById('muscle-title')?.focus());
  }

  return (
    <div className="fsx-map">
      <div className="fsx-bodies">
        <BodyMap view="front" options={options} muscle={picked?.muscle} onPick={pick} />
        <BodyMap view="back" options={options} muscle={picked?.muscle} onPick={pick} />
      </div>

      <button type="button" aria-expanded={listOpen} className="fsx-all" onClick={() => setListOpen(!listOpen)}>
        All muscles
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d={listOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </button>
      {listOpen
        ? sections.map(({ title, items }) => (
            <div key={title} role="group" aria-label={title} className="fsx-region">
              <span aria-hidden="true" className="fsx-small">
                {title}
              </span>
              <div className="fsx-chips">
                {items.map((o) => (
                  <button key={o.muscle} type="button" aria-pressed={picked?.muscle === o.muscle} onClick={() => (picked?.muscle === o.muscle ? onPick(null) : pick(o.muscle))}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))
        : null}

      {picked ? (
        <section aria-labelledby="muscle-title" className="fsx-pick">
          <h2 id="muscle-title" tabIndex={-1} className="fsx-name fsx-heading">
            {picked.label}
          </h2>
          {hasMarker(picked.muscle) ? <p className="fsx-small">The dashed marker shows the area.</p> : null}
          <Link href={exercisesFor(picked.muscle)} className="fsx-primary">
            {picked.allCount ? `See ${picked.allCount} ${picked.label} ${picked.allCount === 1 ? 'exercise' : 'exercises'}` : `See ${picked.label} exercises`}
          </Link>
          {picked.parts.length ? (
            <div role="group" aria-label={`${picked.label}: narrow it down`}>
              <span aria-hidden="true" className="fsx-small">
                Or narrow it down
              </span>
              <div className="fsx-chips">
                {picked.parts.map((part) => (
                  <Link key={part} href={exercisesFor(part)}>
                    {part}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

type BodyProps = {
  view: 'front' | 'back';
  options: MuscleOption[];
  muscle: string | undefined;
  onPick: (muscle: string) => void;
};

/** One body with tap areas. The named buttons below it do the same job for keyboards and screen readers. */
function BodyMap({ view, options, muscle, onPick }: BodyProps) {
  const lit = (muscle ? (art[muscle] ?? []) : []).map((id) => ({ id, primary: true }));
  return (
    <div aria-hidden="true" className="fsx-bodyColumn">
      <div className="fsx-body">
        <svg viewBox="0 0 628 1225">
          <use href={`/images/muscles.svg#${view}`} width={628} height={1225} style={musclesVars(view, lit) as CSSProperties} />
        </svg>
        {zones[view].map(([name, left, top, width, height]) => (
          <button
            key={`${name}-${left}`}
            type="button"
            tabIndex={-1}
            title={options.find((o) => o.muscle === name)?.label}
            className={name === muscle && !art[name] ? 'fsx-mark' : undefined}
            style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
            onClick={() => onPick(name)}
          />
        ))}
      </div>
      <span className="fsx-small">{view === 'front' ? 'Front' : 'Back'}</span>
    </div>
  );
}
