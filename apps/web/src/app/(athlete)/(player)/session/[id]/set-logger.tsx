'use client';

import { nextTarget, percentLoad } from '@fitsphere/core';
import { buttonClass } from '@fitsphere/ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_SETS, type SetRow, type SetText } from '@/lib/session-log';
import type { LastTime } from '@/lib/session-player';
import { BestLiftForm } from './best-lift-form';
import { kg } from './one-set';
import type { PlayerDrill } from './player';

const short = (s: { reps: number; loadKg: number | null }) => (s.loadKg === null ? `${s.reps} reps` : `${s.reps} × ${s.loadKg}`);
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "3 × 8 at 50 kg" when every set matched, else each set listed. */
function describeSets(sets: { reps: number; loadKg: number | null }[]) {
  const first = sets[0]!;
  if (sets.every((s) => s.reps === first.reps && s.loadKg === first.loadKg)) return `${sets.length} × ${first.reps}${first.loadKg === null ? '' : ` at ${first.loadKg} kg`}`;
  return sets.map(short).join(', ');
}

/** The numbers an exercise starts with today, and where they come from. */
export function planFor(drill: PlayerDrill, last: LastTime | null) {
  const planned = Number(drill.prescription.sets);
  const reps = Number(drill.prescription.reps);
  const percent = drill.prescription.load_pct ?? null;
  const coachLoad = percent !== null ? (drill.best ? percentLoad(percent, drill.best.kg) : null) : (drill.prescription.load_kg ?? null);
  // A percent is the coach's own progression, so the automatic next target stays out of it.
  const target = last && percent === null ? nextTarget(reps, planned, last.sets) : null;
  // Left out when nothing says how this is loaded: a plan without kg may still be done with a weight.
  const loadKg = target?.loadKg ?? coachLoad ?? (percent === null && last ? last.sets[0]!.loadKg : undefined);
  return { planned, reps, percent, coachLoad, target, loadKg, needsLoad: percent !== null, fixed: percent !== null || drill.prescription.load_kg != null };
}

export function LastTimeLine({ drill, last }: { drill: PlayerDrill; last: LastTime | null }) {
  const { target, reps } = planFor(drill, last);
  if (!last) return 'First time logging this exercise. Pick a weight you can control for every rep.';
  return (
    <>
      Last time ({shortDate.format(new Date(`${last.date}T00:00:00Z`))}) you did <strong>{describeSets(last.sets)}</strong>.{' '}
      {target?.change === 'increase' ? (
        <>
          Every set hit {reps}, so today try <strong>{target.loadKg} kg</strong>.{' '}
          {/* At home there is often one fixed weight: more reps is the other way to progress. */}
          No heavier weight? Do 2 more reps at {(Math.round(target.loadKg * 100) - 250) / 100} kg.
        </>
      ) : target?.change === 'max' ? (
        <>
          Every set hit {reps}. The log stops at 500 kg, so stay at <strong>{target.loadKg} kg</strong>
          {/* A set takes at most 200 reps. */}
          {reps <= 198 ? ' and do 2 more reps' : ''}.
        </>
      ) : target ? (
        <>
          Not every set hit {reps}, so stay at <strong>{target.loadKg} kg</strong>.
        </>
      ) : null}
    </>
  );
}

const cell = 'box-border min-h-12 w-full min-w-0 rounded-xl border bg-paper px-1 text-center text-[17px] font-semibold tabular-nums disabled:bg-mist disabled:text-ink disabled:opacity-100';

// The kg column is the widest: 122.25 has to fit at 320 px.
const columns = 'grid grid-cols-[1.25rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_3.25rem] gap-2';

/** True when the text is too large for one line per set. Measured, because phones enlarge letters without changing any width CSS can test. */
function useStacked() {
  const box = useRef<HTMLDivElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const [stacked, setStacked] = useState(false);
  useEffect(() => {
    const watch = new ResizeObserver(() => {
      // What the kg box holds in `columns`: its share after 104 px of number, button and gaps, less 12 px of padding and border.
      const room = ((box.current!.clientWidth - 104) * 1.4) / 3.4 - 12;
      setStacked(sample.current!.offsetWidth > room);
    });
    watch.observe(box.current!);
    watch.observe(sample.current!);
    return () => watch.disconnect();
  }, []);
  return { box, sample, stacked };
}

/** A box of one set. Stacked, it carries its own label, as there are no columns to head. */
function Field({ label, stacked, children }: { label: string; stacked: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {stacked ? (
        <span aria-hidden="true" className="text-[14px] text-muted">
          {label}
        </span>
      ) : null}
      {children}
    </div>
  );
}

/** One exercise in the full log: every set in a row that can be typed in, ticked, corrected and unticked. */
export function ExerciseLog({
  drill,
  last,
  rows,
  count,
  current,
  session,
  problem,
  locked,
  disabled,
  waiting,
  textFor,
  isTyped,
  onType,
  onEffort,
  onLog,
  onUndo,
  onAdd,
  onOptions,
}: {
  drill: PlayerDrill;
  last: LastTime | null;
  rows: SetRow[];
  count: number;
  /** The set to do now, when it is in this exercise. */
  current: number | null;
  session: string;
  problem: { setNo: number; text: string } | null;
  /** A finished session: its sets can be corrected, not removed. */
  locked: boolean;
  disabled: boolean;
  waiting: (setNo: number) => boolean;
  textFor: (setNo: number) => SetText & { rpe: number | null };
  isTyped: (setNo: number) => boolean;
  onType: (setNo: number, t: Partial<SetText>) => void;
  onEffort: (setNo: number, rpe: number | null) => void;
  onLog: (setNo: number) => void;
  onUndo: (setNo: number) => void;
  onAdd: () => void;
  onOptions: (() => void) | null;
}) {
  const plan = planFor(drill, last);
  const id = `log-${drill.position}`;
  const { box, sample, stacked } = useStacked();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t border-line pt-5">
      <div className="flex items-start justify-between gap-3">
        <h2 id={id} tabIndex={-1} className="m-0 min-w-0 break-words text-[19px] font-semibold leading-snug outline-none">
          {drill.title}
        </h2>
        {onOptions ? (
          <button type="button" onClick={onOptions} className="-my-2 min-h-11 flex-none text-[15px] font-medium underline underline-offset-4">
            Options<span className="sr-only"> for {drill.title}</span>
          </button>
        ) : null}
      </div>
      <p className="m-0 text-[15px] leading-normal text-ink-soft">
        Plan: {plan.planned} × {plan.reps}
        {plan.percent !== null ? ` at ${plan.percent}% of best lift${plan.coachLoad !== null ? `, ${plan.coachLoad} kg` : ''}` : plan.coachLoad !== null ? ` at ${plan.coachLoad} kg` : ''}. <LastTimeLine drill={drill} last={last} />
      </p>
      {plan.percent !== null ? <BestLiftForm key={drill.best?.kg ?? 'none'} session={session} item={drill.item} percent={plan.percent} best={drill.best} /> : null}

      <div ref={box} role="group" aria-label={`Sets of ${drill.title}`} className={`relative flex flex-col ${stacked ? 'gap-6' : 'gap-2'}`}>
        <span ref={sample} aria-hidden="true" className="invisible absolute text-[17px] font-semibold tabular-nums">
          122.25
        </span>
        {stacked ? null : (
          <div aria-hidden="true" className={`${columns} text-center text-[14px] text-muted`}>
            <span />
            <span>kg</span>
            <span>Reps</span>
            <span>Effort</span>
            <span>Log</span>
          </div>
        )}
        {Array.from({ length: count }, (_, i) => i + 1).map((n) => {
          const row = rows.find((r) => r.setNo === n);
          const text = textFor(n);
          const done = !!row && !isTyped(n);
          const error = problem?.setNo === n ? problem.text : '';
          const edge = n === current ? 'border-2 border-ink' : 'border-line-strong';
          return (
            <div key={n} role="group" aria-label={`Set ${n}`} aria-current={n === current ? 'step' : undefined} className="flex flex-col gap-1.5">
              <div className={stacked ? 'grid grid-cols-2 items-end gap-2' : `${columns} items-center`}>
                <span aria-hidden="true" className={stacked ? 'col-span-2 text-[15px] font-semibold' : 'text-[15px] text-muted'}>
                  {stacked ? `Set ${n}` : n}
                </span>
                <Field label="kg" stacked={stacked}>
                  <input
                    aria-label={`Set ${n} weight in kg`}
                    aria-invalid={/kg/.test(error) || undefined}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={text.load === null ? 'Body' : 'kg?'}
                    value={text.load ?? ''}
                    disabled={disabled}
                    onChange={(e) => onType(n, { load: e.target.value })}
                    className={`${cell} ${edge} placeholder:font-normal placeholder:text-muted`}
                  />
                </Field>
                <Field label="Reps" stacked={stacked}>
                  <input aria-label={`Set ${n} reps`} aria-invalid={/reps/.test(error) || undefined} inputMode="numeric" autoComplete="off" value={text.reps} disabled={disabled} onChange={(e) => onType(n, { reps: e.target.value })} className={`${cell} ${edge}`} />
                </Field>
                <Field label="Effort" stacked={stacked}>
                  <select aria-label={`Set ${n} effort, optional. 1 easy, 10 all-out`} value={text.rpe ?? ''} disabled={disabled} onChange={(e) => onEffort(n, Number(e.target.value) || null)} className={`${cell} border-line-strong appearance-none`}>
                    <option value="">–</option>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Log" stacked={stacked}>
                  <button
                    type="button"
                    data-once
                    aria-pressed={done}
                    aria-label={done ? `Set ${n} logged, ${row.reps} reps, ${kg(row.loadKg)}${locked ? '' : '. Tap to remove it'}` : row ? `Save the change to set ${n}` : `Log set ${n}`}
                    disabled={disabled || (done && locked)}
                    onClick={() => (done ? onUndo(n) : onLog(n))}
                    className={`flex min-h-12 items-center justify-center rounded-xl text-[15px] font-semibold active:scale-[0.94] ${done ? 'bg-ink text-paper' : row || n === current ? 'border border-ink bg-volt text-ink' : 'border border-line-strong bg-paper text-ink'}`}
                  >
                    {row && !done ? (
                      'Save'
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                        <path d="M5 13l4.5 4.5L19 7" />
                      </svg>
                    )}
                  </button>
                </Field>
              </div>
              {row && waiting(n) ? <p className="m-0 pl-7 text-[14px] text-muted">Not sent yet</p> : null}
              {error ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-7">
                  <p role="alert" className="m-0 text-[15px] font-medium text-danger">
                    {error}
                  </p>
                  {/Bodyweight/.test(error) ? (
                    <button type="button" onClick={() => onType(n, { load: null })} className="min-h-11 text-[15px] font-medium underline underline-offset-4">
                      Bodyweight
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
        {/* Below the sets, so the first ones show on a small phone. */}
        <div className="flex flex-wrap items-center justify-between gap-x-5">
          {count < MAX_SETS ? (
            <button type="button" disabled={disabled} onClick={onAdd} className="min-h-11 text-[15px] font-medium underline underline-offset-4">
              Add a set<span className="sr-only"> of {drill.title}</span>
            </button>
          ) : null}
          {drill.href ? (
            <a href={drill.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
              How to do it<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Rounds and timed work in the full log: they need their timer, so this opens it. */
export function TimedRow({ drill, line, done, onOpen }: { drill: PlayerDrill; line: string; done: boolean; onOpen: () => void }) {
  return (
    <section aria-label={drill.title} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="m-0 break-words text-[19px] font-semibold leading-snug">{drill.title}</h2>
        <p className="m-0 text-[15px] text-ink-soft">
          {line}
          {done ? ' · logged' : ''}
        </p>
      </div>
      <button type="button" onClick={onOpen} className={buttonClass({ variant: 'light', size: 'small' })}>
        {done ? 'Edit' : 'Open timer'}
        <span className="sr-only"> for {drill.title}</span>
      </button>
    </section>
  );
}
