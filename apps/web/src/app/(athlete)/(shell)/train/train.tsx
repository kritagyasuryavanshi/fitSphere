'use client';

import { startTimer } from '@fitsphere/core';
import { Button } from '@fitsphere/ui';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { newId } from '@/app/(public)/nutrition/journal-store';
import { describePrescription, prescriptionError, type Prescription } from '@/lib/program-draft';
import { clearRest, REST_S, restAfter, saveRest } from '@/lib/rest-timer';
import { checkSet, type SetText } from '@/lib/session-log';
import { parseLoad } from '@/lib/session-player';
import type { Place } from '@/lib/starter';
import { addEntry, addSet, again, discard, finish, hasWork, isDone, newEntry, nextSet, removeSet, setRounds, sourceOf, start, swap, swapsFor, type Entry, type EntryPlan, type Swap, type Workout } from '@/lib/train';
import { useHydrated } from '@/lib/use-hydrated';
import { SetEditor, setLine } from '../../(player)/session/[id]/one-set';
import { Rest } from './rest';
import { RoundTimer } from './round-timer';
import { accountChanged, useTrainStore } from './store';

export type ReadySession = { id: string; title: string; plan: string; facts: string; long: boolean; entries: EntryPlan[] };
type Choice = { minutes: number; place: Place; focus: string };
type Change = ReturnType<typeof useTrainStore>['change'];
type NewWorkout = Pick<Workout, 'title' | 'source' | 'place'> & { entries: EntryPlan[] };

const field = 'min-h-12 w-full rounded-xl border border-line-strong bg-paper px-3 text-[16px] font-normal';
const labelled = 'flex min-w-0 flex-col gap-1.5 text-[14px] font-medium';
const panel = 'flex flex-col gap-4 rounded-panel border border-line bg-paper p-5 md:p-8';
const h2 = 'm-0 font-display text-[36px] font-normal uppercase leading-none';
const link = 'min-h-11 text-[15px] font-medium underline underline-offset-4';
const day = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

const MODES = [
  ['plan', 'Plan'],
  ['own', 'My own'],
  ['timer', 'Timer'],
] as const;

/** The title and the two ways out. It steps aside once a workout is open, so the set comes first. */
export function TrainTop() {
  return (
    <div className="flex flex-col gap-1 rounded-panel bg-ink p-5 pb-2 text-paper md:p-8">
      <h1 className="m-0 font-display text-[40px] font-normal uppercase leading-[0.95] md:text-[80px]">Workout now</h1>
      <div className="flex flex-wrap gap-x-6">
        <Link href="/today" className="flex min-h-11 items-center text-[15px] text-line-strong underline underline-offset-4 hover:text-paper">
          Today’s plan
        </Link>
        <Link href="/form-check" className="flex min-h-11 items-center text-[15px] text-line-strong underline underline-offset-4 hover:text-paper">
          Check my form
        </Link>
      </div>
    </div>
  );
}

export function Train({ userId, choice, sessions, swaps, limits }: { userId: string; choice: Choice; sessions: ReadySession[]; swaps: Record<string, Swap[]>; limits: boolean }) {
  const hydrated = useHydrated();
  const { store, damaged, notice, failed, change, erase } = useTrainStore(userId);
  const [mode, setMode] = useState<(typeof MODES)[number][0]>('plan');
  const open = hydrated && !damaged && store.draft;
  const begin = (w: NewWorkout) =>
    change((s) => start(s, { ...w, id: newId(), startedAt: Date.now(), entries: w.entries.map((e) => newEntry(newId(), e)) }));

  return (
    <>
      {open ? null : <TrainTop />}
      {/* What was not saved stays in view under the header, wherever the tap was. */}
      <div className={!notice ? 'sr-only' : failed ? 'sticky top-[73px] z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-panel border-2 border-danger bg-paper p-4' : 'rounded-panel bg-mist p-4'}>
        <p role="status" className={`m-0 text-[15px] ${failed ? 'min-w-0 flex-1 basis-52 font-medium' : ''}`}>
          {notice}
        </p>
        {/* An app opened from the home screen has no reload button of its own. */}
        {failed ? (
          <Button variant="light" size="small" onClick={() => location.reload()}>
            Reload
          </Button>
        ) : null}
      </div>
      {/* Until the browser has looked for an open workout, starting another is not offered. */}
      {!hydrated ? null : damaged ? (
        <section className={panel}>
          <p className="m-0 text-[16px]">We cannot read the workouts saved in this browser. Erase them to start again.</p>
          <Confirm label="Erase saved workouts" sure="Yes, erase them" onSure={erase} />
        </section>
      ) : store.draft ? (
        <Open key={store.draft.id} userId={userId} workout={store.draft} swaps={swaps} change={change} />
      ) : (
        <>
          <div role="group" aria-label="What do you want to do?" className="grid grid-cols-3 gap-2">
            {MODES.map(([id, label]) => (
              <Button key={id} variant={mode === id ? 'ink' : 'light'} aria-pressed={mode === id} className="px-1!" onClick={() => setMode(id)}>
                {label}
              </Button>
            ))}
          </div>
          {/* Hidden, not removed, so what was typed in one is still there after a look at another. */}
          <div hidden={mode !== 'plan'}>
            <Ready choice={choice} sessions={sessions} limits={limits} begin={begin} />
          </div>
          <div hidden={mode !== 'timer'}>
            <Rounds begin={begin} />
          </div>
          <section aria-labelledby="own" hidden={mode !== 'own'} className={mode === 'own' ? panel : undefined}>
            <h2 id="own" className={h2}>
              Your own workout
            </h2>
            <p className="m-0 max-w-[56ch] text-[16px] text-ink-soft">Add exercises as you go. Saved only in this browser, so it does not count in your plan or records.</p>
            <ExerciseForm label="Start with this exercise" onAdd={(e) => begin({ title: 'My workout', source: 'own', place: null, entries: [e] })} />
          </section>
          {store.history.length ? (
            <section aria-labelledby="past" className={panel}>
              <h2 id="past" className={h2}>
                Earlier workouts
              </h2>
              <ul className="m-0 flex list-none flex-col border-t border-line p-0">
                {store.history.slice(0, 10).map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5">
                    <span className="min-w-0 break-words text-[16px] font-medium">
                      {w.title}
                      <span className="block text-[14px] font-normal text-muted">
                        {sourceOf(w)} · {day.format(w.finishedAt ?? w.startedAt)} · {w.entries.filter(isDone).length} of {w.entries.length} complete
                      </span>
                    </span>
                    <Button variant="light" size="small" className="flex-none" onClick={() => change((s) => start(s, again(w, Date.now(), newId)))}>
                      Do it again<span className="sr-only">: {w.title}</span>
                    </Button>
                  </li>
                ))}
              </ul>
              <Confirm label="Erase this history" sure="Yes, erase it all" onSure={erase} />
            </section>
          ) : null}
        </>
      )}
      <p className="m-0 text-[14px] text-muted">
        Workouts here are saved only in this browser, under your account. FitSphere and your coach do not get them, other devices do not show them, and clearing your browser data removes them. Today and Progress list them apart: they do not count in your plan, weekly goal or records.
      </p>
    </>
  );
}

/** Two taps for something that cannot be undone. */
function Confirm({ label, sure, onSure }: { label: string; sure: string; onSure: () => void }) {
  const [asked, setAsked] = useState(false);
  return asked ? (
    <span className="flex flex-wrap gap-4">
      <button type="button" className={`${link} text-danger`} onClick={onSure}>
        {sure}
      </button>
      <button type="button" className={link} onClick={() => setAsked(false)}>
        Keep
      </button>
    </span>
  ) : (
    <button type="button" className={`${link} self-start`} onClick={() => setAsked(true)}>
      {label}
    </button>
  );
}

function Ready({ choice, sessions, limits, begin }: { choice: Choice; sessions: ReadySession[]; limits: boolean; begin: (w: NewWorkout) => boolean }) {
  return (
    <section aria-labelledby="ready" className={panel}>
      <h2 id="ready" className={h2}>
        What fits now
      </h2>
      {/* A plain form, so the choice is in the address. The key shows the server's answer after a new search. */}
      <form key={Object.values(choice).join()} action="/train" className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
        <label className={labelled}>
          Time
          <select name="minutes" defaultValue={choice.minutes} className={field}>
            <option value="15">15 min</option>
            <option value="30">30 min</option>
            <option value="45">45 min</option>
            <option value="60">60 min or more</option>
          </select>
        </label>
        <label className={labelled}>
          Equipment
          <select name="place" defaultValue={choice.place} className={field}>
            <option value="bodyweight">None</option>
            <option value="home">A dumbbell or kettlebell</option>
            <option value="full_gym">Full gym</option>
          </select>
        </label>
        <label className={labelled}>
          Focus
          <select name="focus" defaultValue={choice.focus} className={field}>
            <option value="any">Anything</option>
            <option value="boxing">Boxing</option>
            <option value="sc">Strength and conditioning</option>
            <option value="gym">Gym</option>
          </select>
        </label>
        <Button type="submit">Find a session</Button>
      </form>
      {sessions.length ? (
        <>
          <p className="m-0 max-w-[60ch] text-[15px] text-ink-soft">Single sessions from week 1 of our reviewed beginner plans.</p>
          {limits ? (
            <p className="m-0 max-w-[60ch] text-[15px] font-medium">
              They are not adjusted for the injury or limit you told us about. Read each move first, skip what hurts, and ask a doctor or physio if you are not sure.
            </p>
          ) : null}
          <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 rounded-card bg-mist p-4">
                <p className="m-0 text-[18px] font-semibold">
                  {s.title}
                  <span className="block text-[14px] font-normal text-ink-soft">
                    {s.plan} · {s.facts}
                  </span>
                </p>
                {s.long ? <p className="m-0 text-[14px]">This may run past {choice.minutes} minutes. You can finish early.</p> : null}
                <details>
                  <summary className="min-h-11 cursor-pointer py-2.5 text-[15px] font-medium">
                    See {s.entries.length} {s.entries.length === 1 ? 'exercise' : 'exercises'}
                  </summary>
                  <ol className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px]">
                    {s.entries.map((e, i) => (
                      <li key={i}>
                        {e.title} <span className="text-ink-soft">{describePrescription(e.kind, e.plan)}</span>
                      </li>
                    ))}
                  </ol>
                </details>
                <Button variant="volt" className="mt-auto self-start" onClick={() => begin({ title: s.title, source: 'reviewed', place: choice.place, entries: s.entries })}>
                  Start<span className="sr-only"> {s.title}</span>
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="m-0 max-w-[60ch] text-[16px]">
          We have no reviewed session for this time, equipment and focus. Change a choice above, use the round timer, or log your own workout.
        </p>
      )}
    </section>
  );
}

/** Numbers from a form, checked by the same rules as a program. */
function readPlan(p: Prescription): { entry?: Pick<EntryPlan, 'kind' | 'plan'>; error?: string } {
  const error = prescriptionError(p);
  if (error) return { error };
  const { type, ...plan } = p;
  return { entry: { kind: type, plan } };
}

const roundsPlan = (data: FormData): Prescription => ({ type: 'rounds', rounds: Number(data.get('rounds')), work_s: Number(data.get('work')), rest_s: Number(data.get('rest')) });

function RoundFields() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {(
        [
          ['rounds', 'Rounds', 3, 1, 30],
          ['work', 'Work (s)', 120, 10, 3600],
          ['rest', 'Rest (s)', 60, 0, 1800],
        ] as const
      ).map(([name, label, value, min, max]) => (
        <label key={name} className={labelled}>
          {label}
          <input name={name} type="number" inputMode="numeric" required min={min} max={max} defaultValue={value} className={field} />
        </label>
      ))}
    </div>
  );
}

function Rounds({ begin }: { begin: (w: NewWorkout) => boolean }) {
  const [error, setError] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { entry, error } = readPlan(roundsPlan(new FormData(e.currentTarget)));
    setError(error ?? '');
    if (entry) begin({ title: 'Boxing rounds', source: 'own', place: null, entries: [{ ...entry, title: 'Boxing rounds', cue: '', itemId: null, href: null }] });
  };
  return (
    <section aria-labelledby="rounds" className={panel}>
      <h2 id="rounds" className={h2}>
        Boxing round timer
      </h2>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <RoundFields />
        {error ? <Problem text={error} /> : null}
        <Button type="submit" className="self-start">
          Set up the timer
        </Button>
      </form>
    </section>
  );
}

const Problem = ({ text }: { text: string }) => (
  <p role="alert" className="m-0 text-[14px] font-medium text-danger">
    {text}
  </p>
);

/** Adds one of the athlete's own exercises. */
function ExerciseForm({ label, onAdd }: { label: string; onAdd: (e: EntryPlan) => boolean }) {
  const [kind, setKind] = useState<'sets' | 'rounds'>('sets');
  const [error, setError] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title')).trim();
    if (!title) return setError('Name the exercise.');
    const load = parseLoad(String(data.get('load') ?? ''));
    if (load === undefined) return setError('Enter the load in kg, up to 500, or leave it blank and choose at the first set.');
    const { entry, error } = readPlan(kind === 'rounds' ? roundsPlan(data) : { type: 'sets', sets: Number(data.get('sets')), reps: Number(data.get('reps')), load_kg: load });
    setError(error ?? '');
    if (entry && onAdd({ ...entry, title, cue: '', itemId: null, href: null })) form.reset();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className={labelled}>
          Exercise
          <input name="title" required maxLength={80} autoComplete="off" className={field} />
        </label>
        <label className={labelled}>
          Count
          {/* form.reset() leaves this one alone, because React holds its value. */}
          <select value={kind} onChange={(e) => setKind(e.target.value === 'rounds' ? 'rounds' : 'sets')} className={field}>
            <option value="sets">Sets and reps</option>
            <option value="rounds">Timed rounds</option>
          </select>
        </label>
      </div>
      {kind === 'rounds' ? (
        <RoundFields />
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <label className={labelled}>
            Sets
            <input name="sets" type="number" inputMode="numeric" required min={1} max={20} defaultValue={3} className={field} />
          </label>
          <label className={labelled}>
            Reps
            <input name="reps" type="number" inputMode="numeric" required min={1} max={200} defaultValue={10} className={field} />
          </label>
          <label className={labelled}>
            Load (kg)
            <input name="load" inputMode="decimal" placeholder="Later" className={field} />
          </label>
        </div>
      )}
      {error ? <Problem text={error} /> : null}
      <Button type="submit" variant="light" className="self-start">
        {label}
      </Button>
    </form>
  );
}

/** The open workout: also what the athlete comes back to after an interruption. */
function Open({ userId, workout, swaps, change }: { userId: string; workout: Workout; swaps: Record<string, Swap[]>; change: Change }) {
  const { id, entries } = workout;
  // Opens on the first one not done, and stays there after its last set, so Undo does not move away.
  const [picked, setPicked] = useState(() => entries.find((e) => !isDone(e))?.id);
  const entry = entries.find((e) => e.id === picked) ?? entries.at(-1);
  const complete = entries.every(isDone);
  const next = entry && entries.slice(entries.indexOf(entry) + 1).find((e) => !isDone(e));
  const options = entry ? swapsFor(workout, entry, swaps) : [];
  const [offer, setOffer] = useState<{ entry: string; to: Swap } | null>(null);
  const offered = offer && offer.entry === entry?.id ? options.find((o) => o.itemId === offer.to.itemId) : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  // Focus brings the exercise back into view: the list to pick from is below it.
  const pick = (to: string) => {
    setPicked(to);
    heading.current?.focus();
  };

  return (
    <>
      <h1 className="m-0 text-[15px] font-normal text-muted">
        {workout.title}
        {entry ? ` · exercise ${entries.indexOf(entry) + 1} of ${entries.length}` : ''}
      </h1>
      {entry ? (
        <section aria-label={entry.title} className="flex flex-col gap-4">
          <div>
            <h2 ref={heading} tabIndex={-1} className="m-0 break-words font-display text-[40px] outline-none font-normal uppercase leading-[0.95] md:text-[56px]">{entry.title}</h2>
            <p className="m-0 mt-1 text-[15px] text-ink-soft">
              {describePrescription(entry.kind, entry.plan)}
              {entry.swappedFrom ? ` · instead of ${entry.swappedFrom}` : ''}
            </p>
          </div>
          {entry.kind === 'sets' ? (
            <Sets key={`${entry.id}:${entry.itemId}`} userId={userId} workout={id} entry={entry} change={change} />
          ) : (
            <RoundTimer key={entry.id} entry={entry} onRounds={(n) => change((s) => setRounds(s, id, entry.id, n))} />
          )}
          {next ? (
            <Button variant={entry && isDone(entry) ? 'ink' : 'light'} className="w-full" onClick={() => pick(next.id)}>
              Next: {next.title}
            </Button>
          ) : null}
          {entry.cue ? <p className="m-0 text-[16px]">{entry.cue}</p> : null}
          {entry.href ? (
            <a href={entry.href} target="_blank" rel="noopener" className={`${link} inline-flex items-center`}>
              How to do it<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          {options.length ? (
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 text-[15px] font-medium">Swap this exercise</summary>
              <p className="m-0 pb-2 text-[14px] text-ink-soft">Reviewed alternatives, same sets and reps. Choose a new load, and start light.</p>
              <div className="flex flex-wrap gap-2">
                {options.map((o) => (
                  <Button key={o.itemId} variant={o === offered ? 'ink' : 'light'} size="small" aria-pressed={o === offered} onClick={() => setOffer({ entry: entry.id, to: o })}>
                    {o.title}
                  </Button>
                ))}
              </div>
              {offered ? (
                <div role="group" aria-label="Before you swap" className="mt-3 flex flex-col items-start gap-3 rounded-card bg-mist p-4">
                  <p role="status" className="m-0 text-[16px]">
                    {offered.title} instead of {entry.title}: {describePrescription(entry.kind, { ...entry.plan, load_kg: null })}.
                    {entry.plan.load_kg ? ` The ${entry.plan.load_kg} kg was planned for ${entry.title}, so it is not carried over.` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        change((s) => swap(s, id, entry.id, offered), `Swapped to ${offered.title}.`);
                        setOffer(null);
                        heading.current?.focus();
                      }}
                    >
                      Use {offered.title}
                    </Button>
                    <Button variant="light" onClick={() => setOffer(null)}>
                      Keep {entry.title}
                    </Button>
                  </div>
                </div>
              ) : null}
            </details>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Open workout" className={panel}>
        <div>
          <h2 className={h2}>All exercises</h2>
          <p className="m-0 mt-1.5 text-[14px] text-muted">
            Started {day.format(workout.startedAt)} · {entries.filter(isDone).length} of {entries.length} complete · saved as you go
          </p>
        </div>
        <ol aria-label="Exercises" className="m-0 flex list-none flex-col border-t border-line p-0">
          {entries.map((e) => (
            <li key={e.id} className="border-b border-line">
              <button
                type="button"
                aria-current={e === entry ? 'step' : undefined}
                onClick={() => pick(e.id)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 px-2 py-2 text-left text-[16px] ${e === entry ? 'bg-mist font-semibold' : ''}`}
              >
                <span className="min-w-0 break-words">{e.title}</span>
                <span className="flex-none text-[14px] font-normal text-ink-soft">
                  {isDone(e) ? 'Done' : e.kind === 'sets' ? `${e.sets.length} of ${e.plan.sets} sets` : e.kind === 'rounds' ? `${e.roundsDone} of ${e.plan.rounds} rounds` : 'To do'}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {workout.source === 'own' ? (
        <details className="rounded-panel border border-line p-5">
          <summary className="min-h-11 cursor-pointer py-2.5 text-[16px] font-medium">Add an exercise</summary>
          <ExerciseForm label="Add exercise" onAdd={(e) => change((s) => addEntry(s, id, newEntry(newId(), e)), `Added ${e.title}.`)} />
        </details>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button disabled={!hasWork(workout)} onClick={() => change((s) => finish(s, id, Date.now()), 'Workout saved.') && clearRest()}>
          {complete ? 'Finish workout' : 'Finish early'}
        </Button>
        <Confirm label="Discard workout" sure="Yes, discard it" onSure={() => change((s) => discard(s, id), 'Workout discarded.') && clearRest()} />
      </div>
      {!hasWork(workout) ? <p className="m-0 text-[14px] text-muted">Log a set or a round to finish.</p> : null}
    </>
  );
}

const DOUBLE_TAP_MS = 500;

/** One big button logs the set, then the same set again. Undo takes back the last one, and its rest. */
function Sets({ userId, workout, entry, change }: { userId: string; workout: string; entry: Entry; change: Change }) {
  const last = entry.sets.at(-1);
  const planned = nextSet(entry);
  // With no weight known, the first set asks: an empty box never means bodyweight.
  const [text, setText] = useState<SetText>({ reps: String(planned.reps), load: planned.loadKg === null ? (last ? null : '') : String(planned.loadKg) });
  const [error, setError] = useState('');
  const tapped = useRef(-DOUBLE_TAP_MS);
  const undone = useRef(-DOUBLE_TAP_MS);
  const checked = checkSet(text, false);
  const full = entry.sets.length >= 20;
  const restScope = (set: string) => restAfter({ athlete: userId, workout, entry: entry.id, set });

  const log = (at: number) => {
    // A bounced thumb is one set. After an account change nothing is saved either way, and the save below says so.
    if (at - tapped.current < DOUBLE_TAP_MS && !accountChanged(userId)) return;
    if ('error' in checked) return setError(checked.error);
    setError('');
    tapped.current = at;
    const set = newId();
    const done = entry.sets.length + 1;
    if (!change((s) => addSet(s, workout, entry.id, { id: set, ...checked.set }), `Set ${done} saved.`)) return;
    undone.current = -DOUBLE_TAP_MS;
    // A rest comes between planned sets, as in a plan's session: none after the last one.
    if (done < Number(entry.plan.sets)) saveRest(restScope(set), startTimer({ rounds: 1, workS: REST_S, restS: 0 }));
    else clearRest();
  };

  const undo = (at: number, set: string) => {
    // A bounce takes back one set. Only a saved undo starts the guard, so a failed one can be tried again at once.
    if (at - undone.current < DOUBLE_TAP_MS && !accountChanged(userId)) return;
    if (!change((s) => removeSet(s, workout, entry.id, set), 'Last set removed.')) return;
    undone.current = at;
    clearRest();
  };

  return (
    <div className="flex flex-col gap-4">
      <SetEditor
        text={text}
        needsLoad={false}
        problem={error}
        onType={(t) => {
          setText({ ...text, ...t });
          setError('');
          // New numbers are a new set, however quick the tap.
          tapped.current = -DOUBLE_TAP_MS;
        }}
      />
      {error ? <Problem text={error} /> : null}
      <Button variant="volt" disabled={full} className="min-h-16 w-full text-[18px]" onKeyDown={(e) => e.repeat && e.preventDefault()} onClick={(e) => log(e.timeStamp)}>
        {'set' in checked && last && last.reps === checked.set.reps && last.loadKg === checked.set.loadKg ? 'Repeat' : 'Log'} set {entry.sets.length + 1}
        {'set' in checked ? `: ${setLine(checked.set)}` : ''}
      </Button>
      {entry.sets.length ? (
        <ol aria-label="Sets logged" className="m-0 flex list-none flex-wrap gap-2 p-0 text-[14px]">
          {entry.sets.map((s) => (
            <li key={s.id} className="rounded-pill bg-mist px-3 py-1.5">
              {setLine(s)}
            </li>
          ))}
        </ol>
      ) : null}
      {last ? <Rest key={last.id} userId={userId} scope={restScope(last.id)} setNo={entry.sets.length + 1} /> : null}
      {last ? (
        <Button variant="light" className="w-full" onKeyDown={(e) => e.repeat && e.preventDefault()} onClick={(e) => undo(e.timeStamp, last.id)}>
          Undo last set
        </Button>
      ) : null}
    </div>
  );
}
