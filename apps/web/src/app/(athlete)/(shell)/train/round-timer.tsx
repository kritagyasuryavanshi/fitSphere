'use client';

import { clock, pause, resume, roundsCompleted, skip, startTimer, type TimerState } from '@fitsphere/core';
import { Button } from '@fitsphere/ui';
import { useEffect, useRef, useState } from 'react';
import { timerPlan } from '@/lib/session-player';
import { roundsOf, type Entry } from '@/lib/train';
import { useTicking, useWakeLock } from '../../(player)/session/[id]/timer-hooks';

/** Work and rest rounds, or one timed block. Each finished round is saved, so a reload goes on from the next one. */
export function RoundTimer({ entry, onRounds }: { entry: Entry; onRounds: (done: number) => void }) {
  const [timer, setTimer] = useState<TimerState | null>(null);
  // Rounds already done when the timer started: it runs only the ones left.
  const [before, setBefore] = useState(0);
  const change = useTicking(timer, setTimer);
  useWakeLock(!!timer?.running);

  const total = roundsOf(entry);
  const plan = timerPlan(entry.kind, entry.plan)!;
  const running = timer && timer.phase !== 'done' ? timer : null;
  const finished = timer ? before + roundsCompleted(timer) : 0;

  const saved = useRef(0);
  useEffect(() => {
    if (finished > saved.current) onRounds(finished);
    saved.current = finished;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- saves when a round ends, not on every render.
  }, [finished]);

  const phase = timer ? `${timer.phase}-${timer.round}` : '';
  const lastPhase = useRef('');
  useEffect(() => {
    if (phase && lastPhase.current) navigator.vibrate?.(phase.startsWith('done') ? [200, 100, 200] : 300);
    lastPhase.current = phase;
  }, [phase]);

  const round = running ? before + running.round : Math.min(entry.roundsDone + 1, total);
  const label = running
    ? `${entry.kind === 'rounds' ? `Round ${round} of ${total} · ` : ''}${running.phase === 'work' ? 'Work' : 'Rest'}`
    : entry.roundsDone >= total
      ? 'All done'
      : `${entry.kind === 'rounds' ? `Round ${round} of ${total} · ` : ''}Ready`;

  return (
    <div className="flex flex-col items-center gap-3 rounded-panel bg-ink p-6 text-center text-paper">
      <p aria-live="assertive" className="m-0 text-[15px] font-medium text-volt">
        {label}
      </p>
      <p role="timer" aria-label="Time left" className="m-0 font-display text-[112px] leading-[0.9] tabular-nums">
        {clock(running ? running.remainingMs : entry.roundsDone >= total ? 0 : plan.workS * 1000)}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {running ? (
          <>
            <Button variant="volt" onClick={() => change((t) => (t.running ? pause(t) : resume(t)))}>
              {running.running ? 'Pause' : 'Resume'}
            </Button>
            <Button variant="ghost" onClick={() => change(skip)}>
              {running.phase === 'rest' ? 'Skip rest' : entry.kind === 'rounds' ? 'End round' : 'End early'}
            </Button>
          </>
        ) : entry.roundsDone < total ? (
          <Button
            variant="volt"
            onClick={() => {
              setBefore(entry.roundsDone);
              saved.current = entry.roundsDone;
              setTimer(startTimer({ ...plan, rounds: total - entry.roundsDone }));
            }}
          >
            {entry.roundsDone ? 'Start the next round' : 'Start timer'}
          </Button>
        ) : null}
        {!running && entry.roundsDone ? (
          <Button
            variant="ghost"
            onClick={() => {
              setTimer(null);
              onRounds(entry.roundsDone - 1);
            }}
          >
            {entry.kind === 'rounds' ? 'Undo last round' : 'Undo'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
