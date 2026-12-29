'use client';

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { MuscleMap } from '@/components/muscle-map';
import { movementById, type Movement } from './movements';
import { MAX_REPS, MIN_REPS, newPractice, REST_SECONDS, SETS, setPractice, usePractice, type Practice } from './practice';

export type View = 'watch' | 'set';

type Props = {
  movement: Movement;
  view: View;
  onOpen: (id: string, view: View) => void;
  /** Starts a new practice, replacing any other one. */
  onStart: (id: string) => void;
  onClose: () => void;
};
/** Longer than a normal double tap, shorter than a deliberate second press. */
const DOUBLE_TAP_MS = 600;

/** True when the focused button has gone away and focus fell back to the page or the dialog. */
function focusIsLost() {
  const focused = document.activeElement;
  return !focused || focused === document.body || focused instanceof HTMLDialogElement;
}
export function PlayDisc({ small }: { small?: boolean }) {
  return (
    <span aria-hidden="true" className={`fsx-disc ${small ? 'fsx-discSmall' : ''}`}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z" />
      </svg>
    </span>
  );
}

/** A full-screen modal on phones and a panel on desktop. The native dialog gives us the focus trap and Escape. */
export function Player(props: Props) {
  const { movement, onClose } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);

  // A layout effect, so close() runs while the dialog is still in the page and focus goes back to the opener.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const before = root.style.overflow;
    dialog?.showModal();
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = before;
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="demo-title"
      className="fsx-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // Some browsers close on a second Escape without asking first.
        if (!e.currentTarget.open) onClose();
      }}
    >
      <div className="fsx-bar">
        <button type="button" className="fsx-close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Explore
        </button>
        <h2 id="demo-title" tabIndex={-1} className="font-display fsx-barTitle">
          {movement.name}
        </h2>
      </div>
      <Stage key={movement.id} {...props} />
    </dialog>
  );
}

function Stage({ movement, view, onOpen, onStart, onClose }: Props) {
  const practice = usePractice();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState(false);

  // Choosing a movement is the tap that plays it, unless the person asked for less motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    videoRef.current?.play().catch(() => undefined);
  }, []);

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  }

  function seek(to: number) {
    if (videoRef.current) videoRef.current.currentTime = to;
    setTime(to);
  }

  function changeSpeed() {
    const rate = slow ? 1 : 0.5;
    if (videoRef.current) {
      videoRef.current.defaultPlaybackRate = rate;
      videoRef.current.playbackRate = rate;
    }
    setSlow(!slow);
  }

  function retry() {
    setFailed(false);
    videoRef.current?.load();
    videoRef.current?.play().catch(() => undefined);
  }

  return (
    <div className="fsx-stage">
      <div className="fsx-media">
        <div className="fsx-frame">
          <video
            ref={videoRef}
            src={`/explore/${movement.id}.mp4`}
            poster={`/explore/${movement.id}.jpg`}
            aria-label={`${movement.name} demo, AI illustration, no sound`}
            muted
            loop
            playsInline
            preload="auto"
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => {
              setFailed(true);
              setPlaying(false);
            }}
          />
          {failed ? (
            <div role="alert" className="fsx-error">
              <span>The video did not load. The steps still work as text.</span>
              <button type="button" onClick={retry}>
                Try again
              </button>
            </div>
          ) : (
            // A bigger tap area for the Play button below, which is the one for keyboards and screen readers.
            <button type="button" tabIndex={-1} aria-hidden="true" className="fsx-tap" onClick={toggle}>
              {!playing && time === 0 ? <PlayDisc /> : null}
            </button>
          )}
          <span className="fsx-tag">AI illustration · not reviewed</span>
        </div>
        <div className="fsx-controls">
          <button type="button" className="fsx-icon" aria-label={playing ? 'Pause' : 'Play'} disabled={failed} onClick={toggle}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d={playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'} />
            </svg>
          </button>
          <input
            type="range"
            aria-label="Position in the demo"
            aria-valuetext={`${time.toFixed(1)} seconds`}
            min={0}
            max={length || 1}
            step={0.01}
            value={Math.min(time, length || 1)}
            disabled={failed || !length}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <button type="button" className="fsx-speed" aria-pressed={slow} disabled={failed} onClick={changeSpeed}>
            Half speed
          </button>
        </div>
      </div>
      {view === 'set' && practice?.id === movement.id ? (
        <SetPanel movement={movement} practice={practice} onWatch={() => onOpen(movement.id, 'watch')} onClose={onClose} />
      ) : (
        <WatchPanel
          movement={movement}
          practice={practice}
          time={time}
          onCue={(at) => {
            videoRef.current?.pause();
            seek(at);
          }}
          onOpen={onOpen}
          onStart={onStart}
        />
      )}
    </div>
  );
}

type WatchProps = Pick<Props, 'movement' | 'onOpen' | 'onStart'> & { practice: Practice | null; time: number; onCue: (at: number) => void };

function WatchPanel({ movement, practice, time, onCue, onOpen, onStart }: WatchProps) {
  // A seek can land a hair before the cue, so allow a little slack.
  const active = Math.max(0, movement.cues.filter((c) => c.at <= time + 0.05).length - 1);
  const other = practice && practice.id !== movement.id ? movementById(practice.id) : undefined;
  // "See the steps" goes away with the set panel, so move the keyboard to the movement name.
  useEffect(() => {
    if (focusIsLost()) document.getElementById('demo-title')?.focus();
  }, []);
  return (
    <>
      <div className="fsx-text">
        {movement.note ? <p className="fsx-note">{movement.note}</p> : null}
        <ol aria-label="Steps. Choose one to pause the demo there." className="fsx-cues">
          {movement.cues.map((cue, n) => (
            <li key={cue.at}>
              <button
                type="button"
                className="fsx-cue"
                aria-current={n === active ? 'step' : undefined}
                onClick={(e) => {
                  onCue(cue.at);
                  e.currentTarget.scrollIntoView({ block: 'nearest' });
                }}
              >
                <b aria-hidden="true" className="font-display">
                  {n + 1}
                </b>
                {cue.text}
              </button>
            </li>
          ))}
        </ol>
        <div className="fsx-muscles">
          <h3 className="font-display fsx-heading">Muscles</h3>
          <MuscleMap muscles={movement.muscles} />
          <p className="fsx-small">Equipment: {movement.equipment}. This is an AI illustration and no coach has reviewed it.</p>
        </div>
      </div>
      <div className="fsx-foot">
        {other ? (
          <>
            <button type="button" className="fsx-primary" onClick={() => onOpen(other.id, 'set')}>
              Resume {other.name.toLowerCase()}
            </button>
            <button type="button" className="fsx-secondary" onClick={() => onStart(movement.id)}>
              Start this instead
            </button>
          </>
        ) : (
          <button type="button" className="fsx-primary" onClick={() => (practice ? onOpen(movement.id, 'set') : onStart(movement.id))}>
            {practice ? 'Resume your set' : 'Follow a set'}
          </button>
        )}
      </div>
    </>
  );
}

function SetPanel({ movement, practice, onWatch, onClose }: { movement: Movement; practice: Practice; onWatch: () => void; onClose: () => void }) {
  const { reps, sets, rest } = practice;
  const [now, setNow] = useState(() => Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const changedAt = useRef(0);

  // `now` can be old when a rest starts, so never show more than a full rest.
  const left = rest === null ? 0 : Math.min(REST_SECONDS, Math.ceil((rest - now) / 1000));
  const phase = sets.length >= SETS ? 'done' : left > 0 ? 'rest' : 'set';
  const title = phase === 'done' ? 'Sets done' : phase === 'rest' ? 'Rest' : `Set ${sets.length + 1} of ${SETS}`;

  // The deadline is a clock time, so a rest stays right after the phone locks or the tab sleeps.
  useEffect(() => {
    if (rest === null) return undefined;
    const tick = () => {
      const time = Date.now();
      if (time >= rest) setPractice({ ...practice, rest: null });
      else setNow(time);
    };
    const timer = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [practice, rest]);

  // Every step has its own title. When the pressed button goes away with its step, keep the keyboard inside the panel.
  useEffect(() => {
    changedAt.current = performance.now();
    if (focusIsLost()) headingRef.current?.focus();
  }, [title]);

  // A new button can appear under the finger, so drop the second half of a double tap.
  // Keyboard clicks have detail 0 and always work, because focus has already moved to the heading.
  function dropDoubleTap(e: MouseEvent) {
    if (e.detail > 0 && performance.now() - changedAt.current < DOUBLE_TAP_MS) e.stopPropagation();
  }

  function finishSet() {
    const next = [...sets, reps];
    setPractice({ ...practice, sets: next, rest: next.length < SETS ? Date.now() + REST_SECONDS * 1000 : null });
  }

  const changeReps = (by: number) => setPractice({ ...practice, reps: Math.min(MAX_REPS, Math.max(MIN_REPS, reps + by)) });
  const restart = () => setPractice(newPractice(movement.id, reps));
  const finish = () => {
    setPractice(null);
    onClose();
  };

  return (
    <>
      <div className="fsx-text">
        <p role="status" className="sr-only">
          {phase === 'rest' ? `Rest for ${REST_SECONDS} seconds` : title}
        </p>
        <div className="fsx-setTop">
          <h3 ref={headingRef} tabIndex={-1} className="font-display fsx-heading">
            {title}
          </h3>
          {phase === 'rest' ? (
            <span role="timer" aria-label={`${left} seconds left`} className="font-display fsx-timer">
              0:{String(left).padStart(2, '0')}
            </span>
          ) : null}
          {phase === 'set' ? (
            <div role="group" aria-label="Reps in this set" className="fsx-stepper">
              <button type="button" aria-label="Fewer reps" disabled={reps <= MIN_REPS} onClick={() => changeReps(-1)}>
                −
              </button>
              <output>
                {reps} <span>{reps === 1 ? 'rep' : 'reps'}</span>
              </output>
              <button type="button" aria-label="More reps" disabled={reps >= MAX_REPS} onClick={() => changeReps(1)}>
                +
              </button>
            </div>
          ) : null}
        </div>
        <ol aria-label="Your sets" className="fsx-sets">
          {Array.from({ length: SETS }, (_, n) => (
            <li key={n} data-done={n < sets.length}>
              <span>Set {n + 1}</span>
              <b className="font-display">{sets[n] ?? '–'}</b>
            </li>
          ))}
        </ol>
        {phase === 'done' ? (
          <p className="fsx-summary">
            {movement.name}: {sets.reduce((sum, n) => sum + n, 0)} reps in {SETS} sets.
          </p>
        ) : null}
        <p className="fsx-small">
          Practice only. This is not saved to your training log. {movement.note}
        </p>
        <div className="fsx-links" onClickCapture={dropDoubleTap}>
          <button type="button" onClick={onWatch}>
            See the steps
          </button>
          {phase !== 'done' && sets.length ? (
            <button type="button" onClick={restart}>
              Reset
            </button>
          ) : null}
          {phase !== 'done' ? (
            <button type="button" onClick={finish}>
              End practice
            </button>
          ) : null}
        </div>
      </div>
      <div className="fsx-foot" onClickCapture={dropDoubleTap}>
        {phase === 'set' ? (
          <button key="set" type="button" className="fsx-primary" onClick={finishSet}>
            Set done
          </button>
        ) : null}
        {phase === 'rest' ? (
          <button key="rest" type="button" className="fsx-secondary" onClick={() => setPractice({ ...practice, rest: null })}>
            Skip rest
          </button>
        ) : null}
        {phase === 'done' ? (
          <>
            <button key="finish" type="button" className="fsx-primary" onClick={finish}>
              Finish
            </button>
            <button key="again" type="button" className="fsx-secondary" onClick={restart}>
              Start again
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}
