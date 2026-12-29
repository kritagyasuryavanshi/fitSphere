'use client';

import { clock, pause, resume, roundsCompleted, skip, startTimer, type TimerState } from '@fitsphere/core';
import { Button, buttonClass } from '@fitsphere/ui';
import { useEffect, useRef, useState, useTransition } from 'react';
import { describePrescription } from '@/lib/program-draft';
import { timerPlan } from '@/lib/session-player';
import { useHydrated } from '@/lib/use-hydrated';
import { logDrill } from './actions';
import { offline, orOffline } from './offline';
import type { Logged, PlayerDrill } from './player';
import { useTicking, useWakeLock } from './timer-hooks';

function phaseLabel(drill: PlayerDrill, t: TimerState | null) {
  if (drill.type === 'time') return t?.phase === 'done' ? 'Time' : t ? 'Work' : 'Ready';
  const round = `Round ${t?.round ?? 1} of ${drill.prescription.rounds}`;
  if (!t) return `${round} · Ready`;
  return t.phase === 'done' ? `All ${t.rounds} rounds done` : `${round} · ${t.phase === 'work' ? 'Work' : 'Rest'}`;
}

function Choice({ name, value, checked, onChange, label }: { name: string; value: number; checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className={`relative flex h-12 w-full min-w-0 cursor-pointer items-center justify-center rounded-xl text-[16px] transition-[background-color,transform] duration-150 ease-out active:scale-[0.94] ${checked ? 'bg-ink font-semibold text-paper' : 'border border-line-strong bg-paper text-ink'} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" aria-label={label} />
      <span aria-hidden="true">{value}</span>
    </label>
  );
}

type Props = {
  drill: PlayerDrill;
  /** "Drill 2 of 5". */
  place: string;
  existing: Logged | undefined;
  coach: string | null;
  session: string;
  date: string;
  saveLabel: string;
  skipLabel: string;
  onSaved: (l: Logged) => void;
  onSkip: () => void;
};

/** Rounds and timed blocks: the timer, then the log. Give it the drill's position as its key. */
export function TimedDrill({ drill, place, existing, coach, session, date, saveLabel, skipLabel, onSaved, onSkip }: Props) {
  const hydrated = useHydrated();
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [announce, setAnnounce] = useState('');
  const [rounds, setRounds] = useState<number | null>(existing?.rounds ?? null);
  const [technique, setTechnique] = useState(existing?.technique ?? 0);
  const [effort, setEffort] = useState(existing?.effort ?? 0);
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const change = useTicking(timer, setTimer);
  useWakeLock(!!timer?.running);

  const plan = timerPlan(drill.type, drill.prescription)!;
  const planned = drill.type === 'rounds' ? Number(drill.prescription.rounds) : 0;
  const shown = rounds ?? (timer ? roundsCompleted(timer) : 0);

  // Phase changes: a buzz where phones allow it, and words for screen readers.
  const phaseKey = timer ? `${timer.phase}-${timer.round}` : '';
  const firstPhase = useRef(true);
  useEffect(() => {
    if (!phaseKey) return;
    if (firstPhase.current) {
      firstPhase.current = false;
      return;
    }
    navigator.vibrate?.(timer?.phase === 'done' ? [200, 100, 200] : 300);
    setAnnounce(phaseLabel(drill, timer));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on the phase change only.
  }, [phaseKey]);

  const save = () => {
    if (!technique || !effort) return setError('Pick a technique feel and an effort.');
    setError('');
    const entry: Logged = { position: drill.position, rounds: drill.type === 'rounds' ? shown : null, technique, effort, note: note.trim() };
    start(async () => {
      const result = await orOffline(() => logDrill({ session, date, ...entry }), offline('This drill'));
      if ('error' in result) setError(result.error);
      else onSaved(entry);
    });
  };

  return (
    <>
      <p aria-live="assertive" className="sr-only">
        {announce}
      </p>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[15px] text-muted">{place}</p>
        <h1 className="m-0 break-words font-display text-[40px] font-normal uppercase leading-[0.95] md:text-[56px]">{drill.title}</h1>
        <p className="m-0 text-[15px] text-ink-soft">{describePrescription(drill.type, drill.prescription)}</p>
      </div>

      <section aria-label="Round timer" className="flex flex-col gap-3 rounded-panel bg-ink p-5 text-paper md:p-8">
        <p className="m-0 text-[15px] font-medium text-volt">{phaseLabel(drill, timer)}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="timer" aria-label="Time left" className="m-0 font-display text-[88px] leading-[0.9] tabular-nums md:text-[128px]">
            {clock(timer ? timer.remainingMs : plan.workS * 1000)}
          </p>
          {!timer || timer.phase !== 'done' ? (
            <button
              type="button"
              aria-label={!timer ? 'Start timer' : timer.running ? 'Pause' : 'Resume'}
              disabled={!hydrated}
              onClick={() => (timer ? change((t) => (t.running ? pause(t) : resume(t))) : setTimer(() => startTimer(plan)))}
              className="flex size-[72px] flex-none items-center justify-center rounded-full bg-volt text-ink transition-transform duration-150 ease-out active:scale-[0.94]"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={timer?.running ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5v14l11-7z'} />
              </svg>
            </button>
          ) : null}
        </div>
        <p className="m-0 text-[15px] text-line-strong">{drill.type === 'rounds' ? `${clock(plan.workS * 1000)} work · ${clock(plan.restS * 1000)} rest` : `${clock(plan.workS * 1000)} block`}</p>
        <div className="flex flex-wrap gap-2">
          {timer && timer.phase !== 'done' ? (
            <Button variant="ghost" size="small" onClick={() => change(skip)}>
              {timer.phase === 'rest' ? 'Skip rest' : drill.type === 'rounds' ? 'End round' : 'End early'}
            </Button>
          ) : null}
          <Button variant="ghost" size="small" onClick={onSkip}>
            {skipLabel}
          </Button>
        </div>
        {drill.cue ? <p className="m-0 text-[16px]">{drill.cue}</p> : null}
      </section>
      {drill.href ? (
        <a href={drill.href} target="_blank" rel="noopener" className={`${buttonClass({ variant: 'light' })} self-start`}>
          Watch demo<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null}

      <section id="log" aria-labelledby="log-title" className="flex flex-col gap-5 border-t border-line pt-5">
        <div>
          <h2 id="log-title" className="m-0 text-[20px] font-semibold">
            Log it
          </h2>
          <p className="m-0 text-[14px] text-muted">Self-reported · {coach ? `${coach} sees this` : 'Only you see this'}</p>
        </div>
        {drill.type === 'rounds' ? (
          <fieldset className="m-0 border-0 p-0">
            <legend className="pb-2 text-[15px] font-medium">Rounds done</legend>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Fewer rounds" disabled={shown <= 0} onClick={() => setRounds(Math.max(0, shown - 1))} className="size-12 rounded-full border border-line-strong bg-paper text-[20px] disabled:opacity-40">
                −
              </button>
              <output aria-live="polite" className="min-w-8 text-center font-display text-[40px] leading-none">
                {shown}
              </output>
              <button type="button" aria-label="More rounds" disabled={shown >= planned} onClick={() => setRounds(Math.min(planned, shown + 1))} className="size-12 rounded-full border border-line-strong bg-paper text-[20px] disabled:opacity-40">
                +
              </button>
              <span className="text-[15px] text-muted">of {planned}</span>
            </div>
          </fieldset>
        ) : null}
        <fieldset className="m-0 border-0 p-0">
          <legend className="pb-2 text-[15px] font-medium">Technique feel (1–5)</legend>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Choice key={n} name="technique" value={n} checked={technique === n} onChange={() => setTechnique(n)} label={`Technique ${n} of 5`} />
            ))}
          </div>
        </fieldset>
        <fieldset className="m-0 border-0 p-0">
          <legend className="pb-2 text-[15px] font-medium">How hard was it? 1 easy, 10 all-out</legend>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <Choice key={n} name="effort" value={n} checked={effort === n} onChange={() => setEffort(n)} label={`Effort ${n} of 10`} />
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-2 text-[15px] font-medium">
          {coach ? 'Note for your coach' : 'Note for yourself'}
          <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="resize-y rounded-xl border border-line-strong p-3 text-[16px] font-normal" />
        </label>
        {error ? (
          <p role="alert" className="m-0 text-[15px] font-medium text-danger">
            {error}
          </p>
        ) : null}
        <Button variant="volt" className="min-h-16 w-full text-[18px]" onClick={save} disabled={!hydrated || pending}>
          {pending ? 'Saving…' : saveLabel}
        </Button>
      </section>
    </>
  );
}
