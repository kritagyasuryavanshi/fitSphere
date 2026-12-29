'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { MuscleThumb } from '@/components/muscle-map';
import './explore.css';
import { demoIds, heroMovement, movementById, movements, searchMovements, type Movement, type MuscleOption } from './movements';
import { MusclePicker } from './muscles';
import { PlayDisc, Player, type View } from './player';
import { newPractice, SETS, setPractice, usePractice } from './practice';

const stripMuscles = [
  { id: 'chest', primary: true },
  { id: 'quads', primary: false },
  { id: 'glutes', primary: true },
  { id: 'rear_shoulders', primary: false },
];

const mainMuscle = (m: Movement) => m.muscles[0]?.name ?? m.group;

export function Explore({ muscles }: { muscles: MuscleOption[] }) {
  const practice = usePractice();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [muscle, setMuscle] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; view: View } | null>(null);

  const typed = query.trim();
  const picked = muscles.find((o) => o.muscle === muscle);
  const browsing = Boolean(typed) || mapOpen;
  const shown = typed ? searchMovements(typed) : picked ? movements.filter((m) => demoIds[picked.muscle]?.includes(m.id)) : mapOpen ? movements : movements.filter((m) => m !== heroMovement);
  const active = practice ? movementById(practice.id) : undefined;
  const playing = open ? movementById(open.id) : undefined;

  const show = (id: string, view: View) => setOpen({ id, view });

  function start(id: string) {
    setPractice(newPractice(id));
    show(id, 'set');
  }

  function close() {
    setOpen(null);
    // The button that opened the player can be gone by now, for example Resume after Finish.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
    });
  }

  function search(value: string) {
    setQuery(value);
    setMapOpen(false);
    setMuscle(null);
  }

  function toggleMap() {
    setQuery('');
    setMuscle(null);
    setMapOpen(!mapOpen);
  }

  return (
    <div className="wrap fsx-explore">
      <div className="fsx-top">
        <h1 ref={titleRef} tabIndex={-1} className="font-display fsx-title">
          Explore
        </h1>
        <Link href="/exercises" className="fsx-link">
          All exercises
        </Link>
      </div>

      <form
        role="search"
        action="/exercises"
        className="fsx-search"
        onSubmit={(e) => {
          // Results are already on screen, so Enter only puts the phone keyboard away.
          e.preventDefault();
          e.currentTarget.querySelector('input')?.blur();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.25">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l5 5" />
        </svg>
        <input type="search" name="q" aria-label="Search by movement, muscle or equipment" placeholder="Movement, muscle, equipment" autoComplete="off" value={query} onChange={(e) => search(e.target.value)} />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={(e) => {
              e.currentTarget.form?.querySelector('input')?.focus();
              search('');
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.25">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        ) : null}
      </form>

      {practice && active ? (
        <button type="button" className="fsx-resume" onClick={() => show(active.id, 'set')}>
          <span>
            <b>{active.name}</b> {practice.sets.length} of {SETS} sets done
          </span>
          <span className="fsx-resumeGo">{practice.sets.length < SETS ? 'Resume' : 'Summary'}</span>
        </button>
      ) : null}

      <div className={browsing ? undefined : 'fsx-lead'}>
        {browsing ? null : (
          <div>
            <button type="button" aria-label={`Watch the ${heroMovement.name} demo, AI illustration`} className="fsx-hero" onClick={() => show(heroMovement.id, 'watch')}>
              <Image src={`/explore/${heroMovement.id}.jpg`} alt="" width={640} height={360} unoptimized loading="eager" fetchPriority="high" />
              <span className="fsx-tag">AI illustration</span>
              <PlayDisc />
            </button>
            <div className="fsx-info">
              <div>
                <h2 className="fsx-name">{heroMovement.name}</h2>
                <p className="fsx-small">
                  {mainMuscle(heroMovement)} · {heroMovement.equipment}
                </p>
              </div>
              {practice ? null : (
                <button type="button" className="fsx-primary" onClick={() => start(heroMovement.id)}>
                  Follow a set
                </button>
              )}
            </div>
          </div>
        )}
        {typed ? null : (
          <button key="strip" type="button" aria-expanded={mapOpen} className={`fsx-strip ${mapOpen ? 'fsx-stripOpen' : ''}`} onClick={toggleMap}>
            {mapOpen ? null : (
              <span className="fsx-stripArt">
                <MuscleThumb muscles={stripMuscles} />
              </span>
            )}
            <span className="fsx-stripText">
              <span className="fsx-name">Find by muscle</span>
              <span className="fsx-small">{mapOpen ? 'Tap the body or a name' : 'Tap where you want to work'}</span>
            </span>
            <span aria-hidden="true" className="fsx-go">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d={mapOpen ? 'M6 6l12 12M18 6L6 18' : 'M5 12h14M13 6l6 6-6 6'} />
              </svg>
            </span>
          </button>
        )}
      </div>

      {mapOpen ? <MusclePicker options={muscles} picked={picked} onPick={setMuscle} /> : null}

      <section aria-labelledby="demos-title" className="fsx-demos">
        <div className="fsx-demosTop">
          <h2 id="demos-title" className="fsx-name">
            {picked ? `${picked.label} demos` : browsing ? 'Demos' : 'More demos'}
          </h2>
          <p className="fsx-small">Six short AI illustrations, not reviewed by a coach.</p>
          <p role="status" className="sr-only">
            {typed || picked ? `${shown.length} ${shown.length === 1 ? 'demo' : 'demos'} found` : ''}
          </p>
        </div>
        {shown.length ? (
          <ul className="fsx-list">
            {shown.map((m) => (
              <li key={m.id}>
                <button type="button" className="fsx-card" onClick={() => show(m.id, 'watch')}>
                  <span className="fsx-thumb">
                    <Image src={`/explore/${m.id}.jpg`} alt="" width={640} height={360} unoptimized />
                    <PlayDisc small />
                  </span>
                  <span className="fsx-cardText">
                    <span className="fsx-cardName">{m.name}</span>
                    <span className="fsx-small">
                      {mainMuscle(m)} · {m.equipment}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fsx-none">{picked ? `No demo for ${picked.label} yet. Use the exercise link above.` : 'No demo for that yet. The full exercise list may have it.'}</p>
        )}
        {typed ? (
          <Link href={`/exercises?q=${encodeURIComponent(typed)}`} className="fsx-link">
            Search all exercises for “{typed}”
          </Link>
        ) : null}
      </section>

      {open && playing ? <Player movement={playing} view={open.view} onOpen={show} onStart={start} onClose={close} /> : null}
    </div>
  );
}
