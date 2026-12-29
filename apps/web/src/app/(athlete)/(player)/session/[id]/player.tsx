'use client';

import { addTime, clock, startTimer } from '@fitsphere/core';
import { Button, buttonClass, Dialog } from '@fitsphere/ui';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition, type MouseEvent } from 'react';
import { describePrescription, type Numbers, type PrescriptionType } from '@/lib/program-draft';
import { readRest, REST_S, restFor, saveRest } from '@/lib/rest-timer';
import { applyOps, checkSet, minutesFor, nextOpen, openSet, putOp, startText, offerNext, trimTo, typedKey, unsentFor, type Left, type Place, type Rows, type SetValues, type Typed } from '@/lib/session-log';
import type { LastTime } from '@/lib/session-player';
import { useHydrated } from '@/lib/use-hydrated';
import { finishSession } from './actions';
import { BestLiftForm } from './best-lift-form';
import { offline, orOffline } from './offline';
import { EffortRow, LastSet, OfferBox, OneSet, RestScreen, setLine, type Offer } from './one-set';
import { useSessionStore } from './session-store';
import { ExerciseLog, LastTimeLine, planFor, TimedRow } from './set-logger';
import { TimedDrill } from './timed-drill';
import { useRest } from './timer-hooks';
import { WaitingSets } from './waiting-sets';

export type BestLift = { kg: number; estimated: boolean; on_date: string };
export type PlayerDrill = {
  position: number;
  item: string;
  best: BestLift | null;
  type: PrescriptionType;
  prescription: Numbers;
  cue: string;
  title: string;
  href: string | null;
  /** The form checker's movement for this exercise, when it has one. */
  check: string | null;
};
export type Logged = { position: number; rounds: number | null; technique: number; effort: number; note: string };

type Props = {
  /** The signed-in athlete's id, so nothing kept in the browser crosses accounts. */
  athlete: string;
  session: string;
  date: string;
  isToday: boolean;
  title: string;
  line: string;
  coach: string | null;
  /** An injury or limit is on file, so nothing here suggests more load. */
  careful: boolean;
  drills: PlayerDrill[];
  logged: Logged[];
  /** Sets already logged, by exercise position. */
  sets: Rows;
  /** Last time's sets of each exercise, by position. */
  lastTimes: Record<number, LastTime | null>;
  completed: boolean;
  /** When the server rendered the player, sent on finishing so the summary's time covers the whole session. */
  openedAt: string;
};

const dayName = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
// About how long a set of lifting takes, for the time left. The rest after it is REST_S.
const SET_S = 40;
const link = 'min-h-11 text-[16px] font-medium underline underline-offset-4';

export function Player({ athlete, session, date, isToday, title, line, coach, careful, drills, logged, sets, lastTimes, completed, openedAt }: Props) {
  const hydrated = useHydrated();
  const store = useSessionStore(athlete);
  const { saved, change, flush } = store;
  const [logs, setLogs] = useState(() => new Map(logged.map((l) => [l.position, l])));
  // Each save re-renders the page with a new openedAt; keep the first, when the player really opened.
  const [opened] = useState(openedAt);
  /** A set being corrected, which leaves the place in the session as it is. */
  const [fix, setFix] = useState<{ at: number; setNo: number } | null>(null);
  /** Opened from the summary: saving goes back there. */
  const [review, setReview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<{ key: string; text: string } | null>(null);
  const [sheet, setSheet] = useState<'' | 'options' | 'time' | 'hurt'>('');
  const [optionsAt, setOptionsAt] = useState(0);
  const [minutes, setMinutes] = useState(20);
  const [finishError, setFinishError] = useState('');
  const [finishing, startFinish] = useTransition();
  const lastTap = useRef<{ at: number; x: number; y: number; button: Element } | null>(null);
  const scroller = useRef<HTMLElement>(null);

  const rows = applyOps(sets, [...store.confirmed, ...saved.unsent], session, date);
  const rowsOf = (d: PlayerDrill) => rows[d.position] ?? [];
  const mine = saved.place?.session === session && saved.place.date === date ? saved.place : null;
  const planned = (d: PlayerDrill) => mine?.sets[d.position] ?? (d.type === 'sets' ? Number(d.prescription.sets) : 1);
  const openIn = (d: PlayerDrill) => (d.type === 'sets' ? openSet(rowsOf(d), planned(d)) : logs.has(d.position) || !planned(d) ? null : 1);
  const isOpen = (i: number) => !mine?.skipped.includes(drills[i]!.position) && openIn(drills[i]!) !== null;
  // A drill counts as done once logged; an exercise once it has a set.
  const isDone = (d: PlayerDrill) => (d.type === 'sets' ? rowsOf(d).length > 0 : logs.has(d.position));
  const doneCount = drills.filter(isDone).length;

  const firstOpen = nextOpen(drills.length, 0, isOpen);
  // A finished session opens on its summary; otherwise where it was left, or at the first drill still open.
  const at = Math.min(drills.length, completed && !review ? drills.length : (mine?.at ?? (firstOpen === -1 ? drills.length : firstOpen)));
  const shownAt = fix?.at ?? at;
  const drill = drills[shownAt];
  const setNo = fix?.setNo ?? (drill ? openIn(drill) : null);
  const plan = drill?.type === 'sets' ? planFor(drill, lastTimes[drill.position] ?? null) : null;
  const fullLog = saved.view === 'log' && !!drill && !fix && !(review && !plan);
  const locked = completed;

  const scope = drills[at] && !fix && setNo ? restFor({ athlete, session, date, position: drills[at].position, setNo }) : '';
  const rest = useRest(athlete, scope);

  const place = (p: Place | null): Place => (p?.session === session && p.date === date ? p : { session, date, at, skipped: [], sets: {}, typed: {} });
  const move = (edit: (p: Place) => Place) => change((s) => ({ ...s, place: edit(place(s.place)) }));

  const typedOf = (d: PlayerDrill, n: number): Typed => mine?.typed[typedKey(d.position, n)] ?? {};
  const textFor = (d: PlayerDrill, n: number) => {
    const p = planFor(d, lastTimes[d.position] ?? null);
    const typed = typedOf(d, n);
    return { ...startText(rowsOf(d), n, p), rpe: rowsOf(d).find((r) => r.setNo === n)?.rpe ?? null, ...typed };
  };
  const type = (d: PlayerDrill, n: number, t: Typed) => {
    setProblem(null);
    allowNextTap();
    const key = typedKey(d.position, n);
    move((p) => ({ ...p, typed: { ...p.typed, [key]: { ...p.typed[key], ...t } } }));
  };
  const without = (typed: Place['typed'], key: string) => Object.fromEntries(Object.entries(typed).filter(([k]) => k !== key));

  const last = (() => {
    const [position, n] = (mine?.last ?? '').split('.').map(Number);
    const i = drills.findIndex((d) => d.position === position);
    const row = i >= 0 ? rowsOf(drills[i]!).find((r) => r.setNo === n) : undefined;
    return row ? { at: i, drill: drills[i]!, row } : null;
  })();
  const isWaiting = (d: PlayerDrill, n: number) => unsentFor(saved.unsent, session, date).some((o) => o.position === d.position && o.setNo === n);

  const save = (d: PlayerDrill, n: number, set: SetValues | null, edit: (p: Place) => Place) => {
    const row = rowsOf(d).find((r) => r.setNo === n);
    const seen = row ? { reps: row.reps, loadKg: row.loadKg, rpe: row.rpe } : null;
    const op = { id: crypto.randomUUID(), session, date, position: d.position, setNo: n, set, seen: [seen], error: '' };
    change((s) => ({ ...s, unsent: putOp(s.unsent, op), place: edit(place(s.place)) }));
  };

  /** A second tap on the same spot within half a second is the same tap: the button under the thumb has changed by then. */
  const ignoreDoubleTap = (e: MouseEvent) => {
    const button = (e.target as Element).closest('[data-once]');
    if (!button) return;
    const tap = { at: performance.now(), x: e.clientX, y: e.clientY, button };
    const last = lastTap.current;
    // A key press has no place on the screen, so there it is the same button.
    const same = e.detail === 0 ? button === last?.button : !!last && Math.hypot(tap.x - last.x, tap.y - last.y) < 48;
    if (last && same && tap.at - last.at < 450) {
      e.stopPropagation();
      e.preventDefault();
    } else lastTap.current = tap;
  };
  /** Numbers changed since, so the next tap is meant, such as Log after a refused entry is put right. */
  const allowNextTap = () => {
    lastTap.current = null;
  };
  const top = () => scroller.current?.scrollTo({ top: 0 });

  const logSet = (i: number, n: number) => {
    const d = drills[i]!;
    const text = textFor(d, n);
    const checked = checkSet(text, planFor(d, lastTimes[d.position] ?? null).needsLoad);
    const key = typedKey(d.position, n);
    if ('error' in checked) {
      setProblem({ key, text: checked.error });
      setEditing(true);
      return;
    }
    setProblem(null);
    setEditing(false);
    const correcting = rowsOf(d).some((r) => r.setNo === n);
    const set = { ...checked.set, rpe: text.rpe };
    if (correcting) {
      save(d, n, set, (p) => ({ ...p, typed: without(p.typed, key) }));
      setFix(null);
      return;
    }
    const after = [...rowsOf(d), { setNo: n, ...set }];
    const stillOpen = openSet(after, planned(d));
    const to = nextOpen(drills.length, i, (k) => (k === i ? stillOpen !== null : isOpen(k)));
    const nextAt = to === -1 ? drills.length : to;
    const nextSet = to === i ? stillOpen : to === -1 ? null : openIn(drills[to]!);
    // Before the state changes, so the screen that follows already finds its rest.
    if (nextSet && !review) saveRest(restFor({ athlete, session, date, position: drills[nextAt]!.position, setNo: nextSet }), startTimer({ rounds: 1, workS: REST_S, restS: 0 }));
    // The full log stays open after the last set, to check or correct it. Its button leads to the summary.
    save(d, n, set, (p) => ({ ...p, at: to === -1 && saved.view === 'log' ? i : nextAt, last: key, skipped: p.skipped.filter((x) => x !== d.position), typed: without(p.typed, key) }));
    if (saved.view === 'one') top();
  };
  const undo = (i: number, n: number) => {
    const d = drills[i]!;
    const { reps, load, rpe } = textFor(d, n);
    rest.end();
    // The numbers stay in the boxes, so an undo by mistake is one tap to repair.
    save(d, n, null, (p) => ({ ...p, at: i, last: undefined, typed: { ...p.typed, [typedKey(d.position, n)]: { reps, load, rpe } } }));
    setFix(null);
  };
  const setEffort = (d: PlayerDrill, n: number, rpe: number | null) => {
    const row = rowsOf(d).find((r) => r.setNo === n);
    if (row) save(d, n, { reps: row.reps, loadKg: row.loadKg, rpe }, (p) => p);
    else type(d, n, { rpe });
  };

  const goTo = (i: number, fromSummary = false) => {
    setReview(fromSummary);
    setFix(null);
    setEditing(false);
    setProblem(null);
    setSheet('');
    move((p) => ({ ...p, at: i }));
    top();
  };
  /** Moves on from drill i, leaving it open for later or skipping it. */
  const leave = (i: number, skip: boolean) => {
    const position = drills[i]!.position;
    const to = nextOpen(drills.length, i + 1, (k) => k !== i && isOpen(k));
    setSheet('');
    setEditing(false);
    setProblem(null);
    move((p) => ({ ...p, at: to === -1 ? (skip ? drills.length : i) : to, skipped: skip ? [...new Set([...p.skipped, position])] : p.skipped }));
    top();
  };
  const onTimedSaved = (entry: Logged) => {
    setLogs((m) => new Map(m).set(entry.position, entry));
    if (review) return goTo(drills.length);
    const to = nextOpen(drills.length, at + 1, (k) => k !== at && isOpen(k));
    goTo(to === -1 ? drills.length : to);
  };

  const unsent = unsentFor(saved.unsent, session, date).length;
  const finish = () =>
    startFinish(async () => {
      setFinishError('');
      if (unsent && (await flush()) !== 'sent') return setFinishError('Some sets are not sent yet, so the session cannot finish. They are kept. Try again when you are back online.');
      const result = await orOffline(() => finishSession(session, date, opened), offline('The session'));
      if (result && 'error' in result) setFinishError(result.error);
    });

  // Less time: what is still open, without the sets already done.
  const left: Left[] = drills
    .filter((_, i) => isOpen(i))
    .map((d) => {
      const p = d.prescription;
      const setS = d.type === 'sets' ? SET_S + REST_S : d.type === 'time' ? Number(p.seconds) : Number(p.rounds) * (Number(p.work_s) + Number(p.rest_s));
      return { position: d.position, sets: d.type === 'sets' ? planned(d) - rowsOf(d).length : 1, setS };
    });
  const kept = trimTo(left, minutes);
  const keptLeft = left.map((l) => ({ ...l, sets: kept[l.position]! }));

  const nextRow = drill && setNo && plan ? textFor(drill, setNo) : null;
  const next = drill ? (plan && nextRow ? `${drill.title}, set ${setNo}, ${nextRow.load === '' ? `${nextRow.reps} reps` : setLine({ reps: Number(nextRow.reps), loadKg: nextRow.load === null ? null : Number(nextRow.load) })}` : `${drill.title}, ${describePrescription(drill.type, drill.prescription)}`) : '';

  const offer: Offer = (() => {
    if (!last || !drill || !plan || !setNo || fix || last.at !== shownAt || setNo < last.row.setNo) return null;
    const typed = typedOf(drill, setNo);
    if (typed.reps !== undefined || typed.load !== undefined) return null;
    // The next set starts from the planned reps and the weight just used.
    const now = checkSet(textFor(drill, setNo), plan.needsLoad);
    if ('error' in now) return null;
    const next = offerNext(last.row, now.set, { fixed: plan.fixed, careful });
    return next && { setNo, now: now.set, next, hard: last.row.rpe! > 5 };
  })();
  const answer = (to: { reps: number; loadKg: number | null }) => type(drill!, setNo!, { reps: String(to.reps), load: to.loadKg === null ? null : String(to.loadKg) });

  const resting = rest.seconds > 0 && !!drill && !fix;
  const progress = Math.round((doneCount / drills.length) * 100);
  const lineWithDate = isToday ? line : `${line} · for ${dayName.format(new Date(`${date}T00:00:00Z`))}`;
  const optionsDrill = drills[optionsAt];
  const openOptions = (i: number) => {
    setOptionsAt(i);
    setSheet('options');
  };

  // The screen changes under a keyboard or screen reader, so focus follows to the new heading.
  const screen = `${fullLog ? 'log' : `${shownAt}.${setNo}.${resting}`}`;
  const firstScreen = useRef(true);
  useEffect(() => {
    if (!hydrated) return;
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    if (!fullLog) scroller.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the screen changes, not on its other values.
  }, [screen]);

  const lastBox = last && !fix ? (
    <LastSet title={last.drill.title} setNo={last.row.setNo} row={last.row} waiting={isWaiting(last.drill, last.row.setNo)} locked={locked} onFix={() => { setFix({ at: last.at, setNo: last.row.setNo }); setEditing(true); }} onUndo={() => undo(last.at, last.row.setNo)} />
  ) : null;
  const effortBox = last && !fix ? <EffortRow row={last.row} setNo={last.row.setNo} onPick={(rpe) => setEffort(last.drill, last.row.setNo, rpe)} /> : null;

  return (
    // The buttons stay in reach and the rest scrolls. On a very low screen everything scrolls, so the buttons never cover it.
    <div onClickCapture={ignoreDoubleTap} onChangeCapture={allowNextTap} className="flex h-dvh flex-col bg-paper text-ink [@media(max-height:480px)]:h-auto [@media(max-height:480px)]:min-h-dvh">
      <header className="mx-auto w-full max-w-[720px] px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 py-1">
          <Link href="/today" className={`${link} inline-flex items-center`}>
            <span aria-hidden="true">‹&nbsp;</span>
            {completed || !drill ? 'Today' : 'Pause'}
            <span className="sr-only">{completed || !drill ? '' : '. Your place and sets are kept'}</span>
          </Link>
          {drill && !fix && !review ? (
            <div role="group" aria-label="View" className="flex rounded-full border border-line-strong p-0.5">
              {(['one', 'log'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={saved.view === v} disabled={!hydrated} onClick={() => { setProblem(null); setEditing(false); change((s) => ({ ...s, view: v, place: place(s.place) })); top(); }} className={`min-h-11 rounded-full px-4 text-[15px] font-semibold ${saved.view === v ? 'bg-ink text-paper' : 'text-ink'}`}>
                  {v === 'one' ? 'One set' : 'Full log'}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div role="progressbar" aria-label="Drills logged" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${doneCount} of ${drills.length} logged`} className="flex gap-1.5 py-1.5">
          {drills.map((d, i) => (
            <span key={d.position} className={`h-1.5 flex-1 rounded-full ${openIn(d) === null && isDone(d) ? 'bg-ink' : i === shownAt ? 'bg-volt outline outline-1 outline-ink' : 'bg-line'}`} />
          ))}
        </div>
      </header>

      <main ref={scroller} tabIndex={-1} className="flex-1 overflow-y-auto outline-none [@media(max-height:480px)]:overflow-visible">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-4 pb-8 pt-3">
          <p aria-live="assertive" className="sr-only">
            {rest.over && !rest.seconds && setNo ? `Rest over. ${next}.` : ''}
          </p>
          <WaitingSets store={store} titleOf={(op) => (op.session === session && op.date === date ? (drills.find((d) => d.position === op.position)?.title ?? '') : '')} />
          {!drill ? (
            <section aria-labelledby="end-title" className="flex flex-col items-start gap-4">
              <h1 id="end-title" className="m-0 font-display text-[48px] font-normal uppercase leading-[0.92] md:text-[72px]">
                {completed ? 'Session done' : 'Finish the session'}
              </h1>
              <p className="m-0 text-[16px] text-ink-soft">
                {title} · {lineWithDate}
                <br />
                {doneCount} of {drills.length} logged.
              </p>
              {completed ? null : (
                <>
                  {lastBox}
                  {effortBox}
                </>
              )}
              <ol className="m-0 flex w-full list-none flex-col p-0">
                {drills.map((d, i) => {
                  const n = rowsOf(d).length;
                  return (
                    <li key={d.position} className="flex items-center justify-between gap-3 border-b border-line py-2">
                      <span className="min-w-0 break-words text-[16px]">
                        {d.title}
                        <span className="block text-[14px] text-muted">{d.type === 'sets' && n ? `${n} ${n === 1 ? 'set' : 'sets'} logged` : isDone(d) ? 'Logged' : 'Not done'}</span>
                      </span>
                      <button type="button" disabled={!hydrated} onClick={() => { if (d.type === 'sets') change((s) => ({ ...s, view: 'log' })); goTo(i, completed || d.type !== 'sets'); }} className={link}>
                        {isDone(d) ? 'Edit' : 'Log'}
                        <span className="sr-only"> {d.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : fullLog ? (
            <>
              <div>
                <h1 className="m-0 break-words font-display text-[36px] font-normal uppercase leading-[0.95]">{title}</h1>
                <p className="m-0 mt-1 text-[15px] text-muted">
                  {lineWithDate}. Self-reported · {coach ? `${coach} sees this log` : 'Only you see this log'}. Effort is optional: 1 easy, 10 all-out.
                </p>
              </div>
              {offer ? <OfferBox offer={offer} onUse={() => answer(offer.next)} onKeep={() => answer(offer.now)} /> : null}
              {drills.map((d, i) =>
                d.type === 'sets' ? (
                  <ExerciseLog
                    key={d.position}
                    drill={d}
                    last={lastTimes[d.position] ?? null}
                    rows={rowsOf(d)}
                    count={Math.min(20, Math.max(planned(d), ...rowsOf(d).map((r) => r.setNo)))}
                    current={i === at ? setNo : null}
                    session={session}
                    problem={problem?.key.startsWith(`${d.position}.`) ? { setNo: Number(problem.key.split('.')[1]), text: problem.text } : null}
                    locked={locked}
                    disabled={!hydrated}
                    waiting={(n) => isWaiting(d, n)}
                    textFor={(n) => textFor(d, n)}
                    isTyped={(n) => Object.keys(typedOf(d, n)).length > 0}
                    onType={(n, t) => type(d, n, t)}
                    onEffort={(n, rpe) => setEffort(d, n, rpe)}
                    onLog={(n) => logSet(i, n)}
                    onUndo={(n) => undo(i, n)}
                    onAdd={() => move((p) => ({ ...p, at: i, sets: { ...p.sets, [d.position]: Math.min(20, Math.max(planned(d), ...rowsOf(d).map((r) => r.setNo)) + 1) }, skipped: p.skipped.filter((x) => x !== d.position) }))}
                    onOptions={openIn(d) === null || locked ? null : () => openOptions(i)}
                  />
                ) : (
                  <TimedRow key={d.position} drill={d} line={describePrescription(d.type, d.prescription)} done={logs.has(d.position)} onOpen={() => { change((s) => ({ ...s, view: 'one' })); goTo(i, completed); }} />
                ),
              )}
            </>
          ) : resting ? (
            <RestScreen rest={rest.seconds} next={next} onAdd={() => { const now = readRest(scope); if (now) saveRest(scope, addTime(now, 30_000)); }}>
              {lastBox}
              {effortBox}
              {offer ? <OfferBox offer={offer} onUse={() => answer(offer.next)} onKeep={() => answer(offer.now)} /> : null}
            </RestScreen>
          ) : plan && setNo ? (
            <OneSet
              drill={drill}
              place={fix ? `Correcting set ${setNo}` : `Set ${setNo} of ${planned(drill)} · exercise ${shownAt + 1} of ${drills.length}`}
              text={textFor(drill, setNo)}
              editing={editing}
              problem={problem?.key === typedKey(drill.position, setNo) ? problem.text : ''}
              needsLoad={plan.needsLoad}
              check={fix ? null : drill.check}
              advice={fix ? null : <LastTimeLine drill={drill} last={lastTimes[drill.position] ?? null} />}
              onType={(t) => { if (t.load === '') setEditing(true); type(drill, setNo, t); }}
            >
              {offer ? <OfferBox offer={offer} onUse={() => answer(offer.next)} onKeep={() => answer(offer.now)} /> : null}
              {plan.percent !== null && !fix ? <BestLiftForm key={drill.best?.kg ?? 'none'} session={session} item={drill.item} percent={plan.percent} best={drill.best} /> : null}
              {lastBox}
            </OneSet>
          ) : plan ? (
            <section className="flex flex-col gap-4">
              <h1 className="m-0 break-words font-display text-[40px] font-normal uppercase leading-[0.95]">{drill.title}</h1>
              <p className="m-0 text-[16px]">
                {rowsOf(drill).length} {rowsOf(drill).length === 1 ? 'set' : 'sets'} logged.
              </p>
              {lastBox}
            </section>
          ) : (
            <TimedDrill
              key={drill.position}
              drill={drill}
              place={`Drill ${shownAt + 1} of ${drills.length}`}
              existing={logs.get(drill.position)}
              coach={coach}
              session={session}
              date={date}
              saveLabel={review ? 'Save and back to summary' : nextOpen(drills.length, shownAt + 1, (k) => k !== shownAt && isOpen(k)) === -1 ? 'Save and see summary' : 'Save and next drill'}
              skipLabel={review ? 'Back to summary' : 'Skip drill'}
              onSaved={onTimedSaved}
              onSkip={() => (review ? goTo(drills.length) : leave(shownAt, true))}
            />
          )}
        </div>
      </main>

      <footer className={`border-t border-line bg-paper pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 ${drill && !plan && !fullLog && !resting ? 'hidden' : ''}`}>
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-4">
          {fullLog && rest.seconds ? (
            <div className="flex flex-wrap items-center justify-between gap-x-5">
              <p className="m-0 text-[16px] font-semibold">
                Rest{' '}
                <span role="timer" aria-label="Rest left" className="tabular-nums">
                  {clock(rest.seconds * 1000)}
                </span>
              </p>
              <span className="flex gap-5">
                <button type="button" onClick={() => { const now = readRest(scope); if (now) saveRest(scope, addTime(now, 30_000)); }} className={link}>
                  Add 30 s
                </button>
                <button type="button" onClick={rest.end} className={link}>
                  Skip rest
                </button>
              </span>
            </div>
          ) : null}
          {finishError && !drill ? (
            <p role="alert" className="m-0 text-[15px] font-medium text-danger">
              {finishError}
            </p>
          ) : null}
          {!drill ? (
            completed ? (
              <Link href="/today" className={`${buttonClass({ variant: 'volt' })} min-h-16 w-full text-[18px]`}>
                Back to Today
              </Link>
            ) : doneCount ? (
              <Button variant="volt" className="min-h-16 w-full text-[18px]" data-once onClick={finish} disabled={!hydrated || finishing}>
                {finishing ? 'Finishing…' : 'Finish session'}
              </Button>
            ) : (
              <p className="m-0 text-[15px] text-muted">Log at least one drill or set to finish.</p>
            )
          ) : fix ? (
            <div className="flex gap-2">
              <Button variant="volt" className="min-h-16 flex-1 text-[18px]" data-once onClick={() => logSet(fix.at, fix.setNo)}>
                Save set {fix.setNo}
              </Button>
              <Button variant="light" className="min-h-16" data-once onClick={() => { move((p) => ({ ...p, typed: without(p.typed, typedKey(drill.position, fix.setNo)) })); setFix(null); setEditing(false); setProblem(null); }}>
                Cancel
              </Button>
            </div>
          ) : resting && !fullLog ? (
            <>
              <Button variant="volt" className="min-h-16 w-full text-[18px]" data-once onClick={rest.end}>
                {plan ? `Start set ${setNo}` : 'Start next drill'}
              </Button>
              <Button variant="light" data-once onClick={() => openOptions(shownAt)}>
                Change or end
              </Button>
            </>
          ) : review || (fullLog && setNo === null) || (plan && setNo === null) ? (
            <Button variant="volt" className="min-h-16 w-full text-[18px]" data-once onClick={() => goTo(review || firstOpen === -1 ? drills.length : firstOpen)}>
              {review ? 'Back to summary' : firstOpen === -1 ? 'See summary' : 'Next exercise'}
            </Button>
          ) : fullLog ? (
            <div className="flex gap-2">
              <Button variant="volt" className="min-h-16 min-w-0 flex-1 flex-col gap-0! text-[18px] leading-tight" disabled={!hydrated} data-once onClick={() => { if (plan) logSet(at, setNo!); else change((s) => ({ ...s, view: 'one' })); }}>
                <span>{plan ? `Log set ${setNo}` : 'Open timer'}</span>
                <span className="max-w-full truncate text-[14px] font-medium">{drill.title}</span>
              </Button>
              <Button variant="light" className="min-h-16" disabled={!hydrated} data-once onClick={() => goTo(drills.length)}>
                End
              </Button>
            </div>
          ) : (
            <>
              <Button variant="volt" className="min-h-16 w-full text-[20px]" disabled={!hydrated} data-once onClick={() => logSet(shownAt, setNo!)}>
                Done
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="light" className="flex-1 whitespace-nowrap px-3!" disabled={!hydrated} aria-expanded={editing} onClick={() => setEditing(!editing)}>
                  {editing ? 'Close edit' : 'Edit reps or kg'}
                </Button>
                <Button variant="light" className="flex-1 whitespace-nowrap px-3!" disabled={!hydrated} data-once onClick={() => openOptions(shownAt)}>
                  Change or end
                </Button>
              </div>
            </>
          )}
        </div>
      </footer>

      <Dialog open={sheet === 'options'} onClose={() => setSheet('')} title="Change today" description={optionsDrill?.title}>
        <div className="flex flex-col gap-2">
          <Button variant="light" onClick={() => leave(optionsAt, false)} disabled={nextOpen(drills.length, optionsAt + 1, (k) => k !== optionsAt && isOpen(k)) === -1}>
            Do it later today
          </Button>
          <Button variant="light" onClick={() => leave(optionsAt, true)}>
            Skip this exercise
          </Button>
          <Button variant="light" onClick={() => setSheet('time')}>
            I have less time
          </Button>
          <Button variant="light" onClick={() => setSheet('hurt')}>
            Something hurts
          </Button>
          <Button variant="light" onClick={() => goTo(drills.length)}>
            End session
          </Button>
          <p className="m-0 mt-1 text-[15px] text-muted">No coach-checked swap for this exercise yet, so we do not suggest one.</p>
          <Button onClick={() => setSheet('')}>Back to training</Button>
        </div>
      </Dialog>

      <Dialog open={sheet === 'time'} onClose={() => setSheet('')} title="Less time" description="Pick the time you have left. Nothing changes until you use the shorter session, and sets you logged always stay.">
        <div role="group" aria-label="Minutes left" className="flex flex-wrap gap-2">
          {[10, 20, 30, 45].map((m) => (
            <Button key={m} size="small" className="min-h-12" variant={minutes === m ? 'ink' : 'light'} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
              {m} min
            </Button>
          ))}
        </div>
        <p role="status" className="m-0 text-[16px]">
          {minutesFor(keptLeft) === minutesFor(left) ? `What is left takes about ${minutesFor(left)} min, so it fits.` : `About ${minutesFor(keptLeft)} min instead of ${minutesFor(left)}.`}
        </p>
        <ul className="m-0 flex list-none flex-col p-0">
          {left.map((l) => (
            <li key={l.position} className="flex justify-between gap-3 border-b border-line py-2 text-[15px]">
              <span className="min-w-0 break-words">{drills.find((d) => d.position === l.position)!.title}</span>
              <span className="flex-none">{!kept[l.position] ? 'Left out' : l.sets === 1 ? 'Stays' : kept[l.position] === l.sets ? `${l.sets} sets` : `${kept[l.position]} of ${l.sets} sets`}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={minutesFor(keptLeft) === minutesFor(left)}
            onClick={() => {
              const next = Object.fromEntries(left.map((l) => { const d = drills.find((x) => x.position === l.position)!; return [l.position, d.type === 'sets' ? rowsOf(d).length + kept[l.position]! : kept[l.position]!]; }));
              const to = nextOpen(drills.length, Math.min(at, drills.length - 1), (k) => isOpen(k) && kept[drills[k]!.position]! > 0);
              move((p) => ({ ...p, at: to === -1 ? drills.length : to, sets: { ...p.sets, ...next } }));
              setSheet('');
            }}
          >
            Use the shorter session
          </Button>
          <Button variant="light" onClick={() => setSheet('')}>
            Keep it as it is
          </Button>
        </div>
      </Dialog>

      <Dialog open={sheet === 'hurt'} onClose={() => setSheet('')} title="Stop this one" description="Stop the exercise that hurts. Sharp, strong or new pain means stop for today, and see a doctor or physiotherapist before you train it again. FitSphere cannot tell you what is wrong.">
        <div className="flex flex-col gap-2">
          <Button onClick={() => goTo(drills.length)}>End session</Button>
          <Button variant="light" onClick={() => leave(optionsAt, true)}>
            Skip this exercise
          </Button>
          <Button variant="light" onClick={() => setSheet('')}>
            Back
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
