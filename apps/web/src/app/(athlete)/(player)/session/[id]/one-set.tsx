'use client';

import { clock } from '@fitsphere/core';
import { Button, buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { EFFORTS, type SetRow, type SetText } from '@/lib/session-log';
import type { PlayerDrill } from './player';

export const kg = (n: number | null) => (n === null ? 'bodyweight' : `${n} kg`);
export const setLine = (s: { reps: number; loadKg: number | null }) => (s.loadKg === null ? `${s.reps} ${s.reps === 1 ? 'rep' : 'reps'}` : `${s.reps} × ${s.loadKg} kg`);

export type Offer = { setNo: number; now: { reps: number; loadKg: number | null }; next: { reps: number; loadKg: number | null }; hard: boolean } | null;

/** How the set felt: optional, and each answer shows the number it saves. */
export function EffortRow({ row, setNo, onPick }: { row: SetRow; setNo: number; onPick: (rpe: number | null) => void }) {
  const other = row.rpe !== null && !EFFORTS.some((e) => e.rpe === row.rpe);
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="pb-2 text-[15px] font-medium">
        How was set {setNo}? <span className="font-normal text-muted">Optional{other ? ` · you chose ${row.rpe} of 10` : ''}</span>
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {EFFORTS.map((e) => (
          <Button key={e.rpe} variant={row.rpe === e.rpe ? 'ink' : 'light'} aria-pressed={row.rpe === e.rpe} className="min-h-14 flex-col gap-0! px-1! leading-tight" onClick={() => onPick(row.rpe === e.rpe ? null : e.rpe)}>
            <span>{e.label}</span>
            <span className="text-[13px] font-normal">{e.hint}</span>
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/** A suggested change. It names the one set it would change, and does nothing until the athlete says so. */
export function OfferBox({ offer, onUse, onKeep }: { offer: Offer; onUse: () => void; onKeep: () => void }) {
  if (!offer) return null;
  return (
    <section aria-label="Suggested change" className="flex flex-col gap-3 rounded-card bg-mist p-4">
      <p className="m-0 text-[16px]">
        {offer.hard ? 'That was too hard.' : 'That was easy.'} Change set {offer.setNo} from {setLine(offer.now)} to <strong>{setLine(offer.next)}</strong>?
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="small" className="min-h-12" onClick={onUse}>
          Use {setLine(offer.next)}
        </Button>
        <Button size="small" variant="light" className="min-h-12" onClick={onKeep}>
          Keep {setLine(offer.now)}
        </Button>
      </div>
    </section>
  );
}

/** − and + around a field that can also be typed in. */
function Stepper({ label, value, step, max, onChange, invalid, inputMode }: { label: string; value: string; step: number; max: number; onChange: (v: string) => void; invalid: boolean; inputMode: 'numeric' | 'decimal' }) {
  const n = Number(value.replace(',', '.')) || 0;
  const move = (by: number) => onChange(String(Math.round(Math.min(max, Math.max(0, n + by)) * 100) / 100));
  const button = 'size-12 flex-none rounded-full border border-line-strong bg-paper text-[22px] leading-none active:scale-[0.94] disabled:opacity-40';
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="text-[15px] font-medium">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`${label}: ${step} less`} disabled={n <= 0} onClick={() => move(-step)} className={button}>
          −
        </button>
        <input
          aria-label={label}
          aria-invalid={invalid || undefined}
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`box-border min-h-14 w-24 rounded-xl bg-paper px-2 text-center text-[24px] font-semibold tabular-nums ${invalid ? 'border-2 border-danger' : 'border border-line-strong'}`}
        />
        <button type="button" aria-label={`${label}: ${step} more`} disabled={n >= max} onClick={() => move(step)} className={button}>
          +
        </button>
      </div>
    </div>
  );
}

/** Weight as a question until it is answered: an empty box never means bodyweight. */
export function SetEditor({ text, needsLoad, problem, onType }: { text: SetText; needsLoad: boolean; problem: string; onType: (t: Partial<SetText>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Stepper label="Reps" value={text.reps} step={1} max={200} inputMode="numeric" invalid={/reps/.test(problem)} onChange={(reps) => onType({ reps })} />
      {text.load === null ? (
        <p className="m-0 flex flex-wrap items-center gap-x-4 text-[16px]">
          Bodyweight
          {needsLoad ? null : (
            <button type="button" onClick={() => onType({ load: '' })} className="min-h-12 font-medium underline underline-offset-4">
              Add a weight
            </button>
          )}
        </p>
      ) : (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <Stepper label="Weight in kg" value={text.load} step={2.5} max={500} inputMode="decimal" invalid={/kg/.test(problem)} onChange={(load) => onType({ load })} />
          {needsLoad ? null : (
            <Button variant="light" onClick={() => onType({ load: null })}>
              Bodyweight
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** One set on the screen: what to do now, in numbers that read from the floor. */
export function OneSet({
  drill,
  place,
  text,
  editing,
  problem,
  needsLoad,
  advice,
  check,
  children,
  onType,
}: {
  drill: PlayerDrill;
  /** "Set 1 of 3 · exercise 2 of 5". */
  place: string;
  text: SetText;
  editing: boolean;
  problem: string;
  needsLoad: boolean;
  advice: ReactNode;
  /** The form check for this movement, when the checker covers it. */
  check: string | null;
  children?: ReactNode;
  onType: (t: Partial<SetText>) => void;
}) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[15px] text-muted">{place}</p>
        <h1 className="m-0 break-words font-display text-[40px] font-normal uppercase leading-[0.95] md:text-[56px]">{drill.title}</h1>
      </div>
      {editing ? (
        <SetEditor text={text} needsLoad={needsLoad} problem={problem} onType={onType} />
      ) : (
        <div className="flex flex-wrap items-end gap-x-9 gap-y-3">
          <p className="m-0 flex flex-col">
            <span className="font-display text-[72px] leading-[0.95] tabular-nums">{text.reps || '?'}</span>
            <span className="text-[15px] font-medium">reps</span>
          </p>
          {text.load ? (
            <p className="m-0 flex flex-col">
              <span className="font-display text-[72px] leading-[0.95] tabular-nums">{text.load}</span>
              <span className="text-[15px] font-medium">kg</span>
            </p>
          ) : text.load === null ? (
            <p className="m-0 pb-0.5 text-[15px] font-medium">bodyweight</p>
          ) : (
            <div role="group" aria-label="Are you using a weight?" className="flex flex-col gap-1.5">
              <span className="text-[15px] font-medium">Using a weight?</span>
              <span className="flex gap-2">
                {needsLoad ? null : (
                  <Button size="small" variant="light" className="min-h-12" onClick={() => onType({ load: null })}>
                    Bodyweight
                  </Button>
                )}
                <Button size="small" variant="light" className="min-h-12" onClick={() => onType({ load: '' })}>
                  Add kg
                </Button>
              </span>
            </div>
          )}
        </div>
      )}
      {problem ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          {problem}
        </p>
      ) : null}
      {children}
      {drill.cue ? <p className="m-0 text-[17px]">{drill.cue}</p> : null}
      {drill.href || check ? (
        <div className="flex flex-wrap gap-2">
          {drill.href ? (
            <a href={drill.href} target="_blank" rel="noopener" className={`${buttonClass({ variant: 'light' })} flex-1 whitespace-nowrap px-3!`}>
              How to do it<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          {check ? (
            <Link href={`/form-check?m=${check}`} className={`${buttonClass({ variant: 'light' })} flex-1 whitespace-nowrap px-3!`}>
              Check form
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className="text-[15px] leading-normal text-ink-soft">{advice}</div>
    </>
  );
}

/** The set just logged, with the two ways to correct it. */
export function LastSet({ title, setNo, row, waiting, locked, onFix, onUndo }: { title: string; setNo: number; row: SetRow; waiting: boolean; /** A finished session keeps its sets. */ locked: boolean; onFix: () => void; onUndo: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 border-y border-line py-1">
      <p className="m-0 min-w-0 flex-1 basis-40 py-1 text-[15px]">
        <span className="font-medium">{waiting ? 'Not sent yet:' : 'Logged:'}</span> {title}, set {setNo}, {setLine(row)}
      </p>
      <span className="flex gap-5">
        <button type="button" onClick={onFix} className="min-h-12 min-w-11 text-[16px] font-medium underline underline-offset-4">
          Fix<span className="sr-only"> set {setNo}</span>
        </button>
        {locked ? null : (
          <button type="button" onClick={onUndo} className="min-h-12 min-w-11 text-[16px] font-medium underline underline-offset-4">
            Undo<span className="sr-only"> set {setNo}</span>
          </button>
        )}
      </span>
    </div>
  );
}

export function RestScreen({ rest, next, onAdd, children }: { rest: number; next: string; onAdd: () => void; children: ReactNode }) {
  return (
    <>
      <div>
        <h1 className="m-0 font-display text-[40px] font-normal uppercase leading-[0.95]">Rest</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="timer" aria-label="Rest left" className="m-0 font-display text-[88px] leading-[0.95] tabular-nums">
            {clock(rest * 1000)}
          </p>
          <Button variant="light" onClick={onAdd}>
            Add 30 s
          </Button>
        </div>
        <p className="m-0 mt-2 text-[17px]">
          <strong>Next:</strong> {next}
        </p>
      </div>
      {children}
    </>
  );
}
