'use client';

import { Button, Input, Tag } from '@fitsphere/ui';
import { useActionState, useEffect, useRef, useState } from 'react';
import {
  copyWeek,
  defaultPrescription,
  describePrescription,
  type DraftItem,
  type DraftSession,
  maxWeekUsed,
  move,
  type Numbers,
  prescriptionError,
  type PrescriptionType,
  startingNumbers,
  toPayload,
  typeLabels,
} from '@/lib/program-draft';
import { useHydrated } from '@/lib/use-hydrated';
import { TextArea } from '../../../../welcome/fields';
import { saveProgram } from '../actions';

export type LibraryItem = { id: string; title: string; categoryId: string; categoryName: string; discipline: string; mine: boolean };
type Program = { id: string; title: string; summary: string; weeks: number };
const SHOWN = 60;
const LEAVE = 'You have unsaved changes. Leave without saving?';
type Selected = { session: string; item: string } | null;

const numberFields: Record<PrescriptionType, { key: keyof Numbers; label: string; optional?: boolean; step?: string }[]> = {
  rounds: [
    { key: 'rounds', label: 'Rounds' },
    { key: 'work_s', label: 'Work (seconds)' },
    { key: 'rest_s', label: 'Rest (seconds)' },
  ],
  time: [{ key: 'seconds', label: 'Time (seconds)' }],
  sets: [
    { key: 'sets', label: 'Sets' },
    { key: 'reps', label: 'Reps' },
    { key: 'load_kg', label: 'Load (kg, optional)', optional: true, step: '0.5' },
    { key: 'load_pct', label: 'Or % of best lift', optional: true },
  ],
};

export function Builder({ program, stamp, sessions: initial, library, saved }: { program: Program; stamp: string; sessions: DraftSession[]; library: LibraryItem[]; saved: boolean }) {
  const [state, action, pending] = useActionState(saveProgram, {});
  const hydrated = useHydrated();
  const counter = useRef(0);
  const newKey = () => `new-${++counter.current}`;

  // The draft as this tab loaded it: kept across page refreshes, so a save after another tab's save is refused.
  const [loaded] = useState(stamp);
  const [title, setTitle] = useState(program.title);
  const [summary, setSummary] = useState(program.summary);
  const [weeks, setWeeks] = useState(program.weeks);
  const [sessions, setSessionsRaw] = useState(initial);
  // Any edit makes the draft dirty; a save reloads the page from the server, which starts clean.
  const [dirty, setDirty] = useState(false);
  const setSessions: typeof setSessionsRaw = (next) => {
    setDirty(true);
    setSessionsRaw(next);
  };
  const submitting = useRef(false);
  // A save that returns an error leaves the edits unsaved, so the leave warning comes back on.
  useEffect(() => {
    if (!pending) submitting.current = false;
  }, [pending, state]);

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (submitting.current) return;
      e.preventDefault();
    };
    // In-app links do not fire beforeunload, so ask on any link click while there are unsaved changes.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href]');
      if (link && !link.getAttribute('target') && !window.confirm(LEAVE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);
  const [week, setWeek] = useState(1);
  const [copied, setCopied] = useState('');
  const [added, setAdded] = useState('');
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(''), 4000);
    return () => clearTimeout(t);
  }, [added]);
  const copySelect = useRef<HTMLSelectElement>(null);
  const [target, setTarget] = useState<string | null>(initial[0]?.key ?? null);
  const [selected, setSelected] = useState<Selected>(null);
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState('all');
  const search = useRef<HTMLInputElement>(null);
  // Edit opens the drill's settings; on a phone they sit below every session, so Edit scrolls there.
  const editor = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!selected) return;
    editor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    editor.current?.querySelector('select')?.focus({ preventScroll: true });
  }, [selected]);

  // Day order, as they are saved; sessions on the same day keep the order they were added in.
  const inWeek = sessions.filter((s) => s.week === week).sort((a, b) => a.day - b.day);
  const updateSession = (key: string, change: (s: DraftSession) => DraftSession) => setSessions((all) => all.map((s) => (s.key === key ? change(s) : s)));
  const updateItem = (sessionKey: string, itemKey: string, change: (i: DraftItem) => DraftItem) =>
    updateSession(sessionKey, (s) => ({ ...s, items: s.items.map((i) => (i.key === itemKey ? change(i) : i)) }));

  const addSession = () => {
    const used = new Set(inWeek.map((s) => s.day));
    const day = [1, 2, 3, 4, 5, 6, 7].find((d) => !used.has(d)) ?? 7;
    const key = newKey();
    setSessions((all) => [...all, { key, week, day, title: '', items: [] }]);
    setTarget(key);
  };
  // '' is "all later weeks". Copying replaces what those weeks hold, so ask first when they hold something.
  const copyTo = (value: string) => {
    const to = value ? [Number(value)] : Array.from({ length: weeks - week }, (_, i) => week + 1 + i);
    const held = to.filter((w) => sessions.some((s) => s.week === w));
    if (held.length && !window.confirm(`Replace the sessions in week ${held.join(', ')}?`)) return;
    setSessions((all) => copyWeek(all, week, to, newKey));
    setCopied(`Week ${week} copied to week ${to.join(', ')}.`);
  };
  const removeSession = (key: string) => {
    setSessions((all) => all.filter((s) => s.key !== key));
    if (target === key) setTarget(null);
    if (selected?.session === key) setSelected(null);
  };
  // Drills go to the session the coach picked, else the week's first one; a week without one gets a session on day 1.
  const targetSession = inWeek.find((s) => s.key === target) ?? inWeek[0];
  const addItem = (c: LibraryItem) => {
    const key = newKey();
    const item: DraftItem = { key, item: c.id, title: c.title, cue: '', ...defaultPrescription(c.categoryId) };
    const session = targetSession?.key ?? newKey();
    if (targetSession) updateSession(session, (s) => ({ ...s, items: [...s.items, item] }));
    else setSessions((all) => [...all, { key: session, week, day: 1, title: '', items: [item] }]);
    setTarget(session);
    setSelected({ session, item: key });
    setAdded(`${c.title} added to ${targetSession ? sessionName(targetSession) : 'Day 1'}, week ${week}.`);
  };

  const chosen = selected ? sessions.find((s) => s.key === selected.session)?.items.find((i) => i.key === selected.item) : undefined;
  const errors = sessions.flatMap((s) => s.items.map((i) => prescriptionError(i))).filter(Boolean);
  const unavailable = sessions.some((s) => s.items.some((i) => i.unavailable));
  const sports = [...new Map(library.map((c) => [c.categoryId, c.categoryName]))];
  const q = query.trim().toLowerCase();
  const found = library.filter((c) => (sport === 'all' || c.categoryId === sport) && (!q || c.title.toLowerCase().includes(q) || c.discipline.toLowerCase().includes(q)));
  const sessionName = (s: DraftSession) => `Day ${s.day}${s.title.trim() ? ` · ${s.title.trim()}` : ''}`;

  return (
    <form
      action={action}
      onSubmit={() => {
        submitting.current = true;
      }}
      noValidate
      className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <input type="hidden" name="id" value={program.id} />
      <input type="hidden" name="stamp" value={state.stamp ?? loaded} />
      <input type="hidden" name="sessions" value={JSON.stringify(toPayload(sessions))} />

      <div className="flex flex-col gap-6">
        {saved && !dirty ? (
          <span role="status" className="self-start">
            <Tag variant="success">Draft saved</Tag>
          </span>
        ) : dirty ? (
          <span className="self-start text-[14px] font-medium text-muted">Unsaved changes</span>
        ) : null}
        <p className="m-0 text-[14px] text-ink-soft">
          Save draft keeps changes to yourself. Publish changes sends them to athletes. Athletes already in the program see them from tomorrow.
        </p>
        <Input
          label="Program name"
          name="title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
          maxLength={120}
          error={state.field === 'title' ? state.error : undefined}
        />
        <TextArea
          label="Summary"
          name="summary"
          value={summary}
          rows={2}
          maxLength={500}
          onChange={(e) => {
            setSummary(e.target.value);
            setDirty(true);
          }}
        />
        <label className="flex flex-col gap-2 text-[15px] font-medium">
          Length
          <select
            name="weeks"
            value={weeks}
            onChange={(e) => {
              const n = Number(e.target.value);
              setWeeks(n);
              setDirty(true);
              if (week > n) setWeek(n);
            }}
            className="min-h-12 max-w-[200px] border border-line-strong bg-paper px-3 text-[16px] font-normal rounded-xl"
          >
            {Array.from({ length: 26 }, (_, i) => i + 1)
              .filter((n) => n >= maxWeekUsed(sessions))
              .map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'week' : 'weeks'}
                </option>
              ))}
          </select>
          <span className="text-[14px] font-normal text-muted">To make it shorter, first remove the sessions in the last weeks.</span>
        </label>

        <nav aria-label="Weeks" className="flex flex-wrap gap-2">
          {Array.from({ length: weeks }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={week === n}
              onClick={() => setWeek(n)}
              className={`inline-flex min-h-11 items-center rounded-pill px-5 text-[15px] font-medium transition-colors duration-150 ${week === n ? 'bg-ink text-paper' : 'border border-line-strong hover:border-ink'}`}
            >
              Week {n}
            </button>
          ))}
        </nav>

        {!inWeek.length ? <p className="m-0 rounded-panel bg-mist p-6 text-[16px] text-ink-soft">No sessions in week {week} yet.</p> : null}
        {inWeek.map((s, n) => (
          <section key={s.key} aria-label={`Session ${n + 1}`} className={`flex flex-col gap-4 rounded-panel border p-5 transition-colors duration-200 md:p-6 ${targetSession?.key === s.key ? 'border-ink' : 'border-line hover:border-line-strong'}`}>
            <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
              <label className="flex flex-col gap-2 text-[15px] font-medium">
                Day of the week
                <select
                  aria-label={`Day for session ${n + 1}`}
                  value={s.day}
                  onChange={(e) => updateSession(s.key, (x) => ({ ...x, day: Number(e.target.value) }))}
                  className="min-h-12 border border-line-strong bg-paper px-3 text-[16px] font-normal rounded-xl"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>
                      Day {d}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Session title"
                aria-label={`Title for session ${n + 1}`}
                value={s.title}
                maxLength={80}
                placeholder="Jab and footwork"
                onChange={(e) => updateSession(s.key, (x) => ({ ...x, title: e.target.value }))}
              />
            </div>

            {s.items.length ? (
              <ol aria-label={`Drills in ${sessionName(s)}`} className="m-0 flex list-none flex-col p-0">
                {s.items.map((it, i) => {
                  const error = it.unavailable ? 'No longer published in the library. Remove it to save.' : prescriptionError(it);
                  return (
                    <li key={it.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2">
                      {/* The name takes the whole row on a phone; the actions wrap below it. */}
                      <div className="flex min-w-0 flex-[1_1_100%] flex-col sm:flex-[1_1_0]">
                        <span className="text-[16px] font-medium">{it.title}</span>
                        <span className={`text-[14px] ${error ? 'font-medium text-danger' : 'text-muted'}`}>{error ?? describePrescription(it.type, it)}</span>
                      </div>
                      <button type="button" onClick={() => setSelected({ session: s.key, item: it.key })} className="min-h-11 px-2 text-[14px] font-medium underline">
                        Edit<span className="sr-only"> {it.title}</span>
                      </button>
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => updateSession(s.key, (x) => ({ ...x, items: move(x.items, i, -1) }))}
                        className="min-h-11 px-2 text-[14px] underline disabled:no-underline disabled:opacity-40"
                      >
                        Up<span className="sr-only">: move {it.title} up</span>
                      </button>
                      <button
                        type="button"
                        disabled={i === s.items.length - 1}
                        onClick={() => updateSession(s.key, (x) => ({ ...x, items: move(x.items, i, 1) }))}
                        className="min-h-11 px-2 text-[14px] underline disabled:no-underline disabled:opacity-40"
                      >
                        Down<span className="sr-only">: move {it.title} down</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateSession(s.key, (x) => ({ ...x, items: x.items.filter((y) => y.key !== it.key) }));
                          if (selected?.item === it.key) setSelected(null);
                        }}
                        className="min-h-11 px-2 text-[14px] underline"
                      >
                        Remove<span className="sr-only"> {it.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="m-0 text-[15px] text-muted">No drills yet. Add them from the library.</p>
            )}

            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => {
                  setTarget(s.key);
                  search.current?.focus();
                }}
                className="min-h-11 text-[15px] font-medium underline underline-offset-4"
              >
                Add from library<span className="sr-only"> to session {n + 1}</span>
              </button>
              <button type="button" onClick={() => removeSession(s.key)} className="min-h-11 text-[15px] text-danger underline underline-offset-4">
                Remove session<span className="sr-only"> {n + 1}</span>
              </button>
            </div>
          </section>
        ))}
        <button type="button" onClick={addSession} className="min-h-11 self-start text-[15px] font-medium underline underline-offset-4">
          Add session to week {week}
        </button>
        {weeks > 1 && inWeek.length ? (
          <div className="flex flex-wrap items-end gap-3 border-t border-line pt-5">
            <label className="flex flex-col gap-2 text-[15px] font-medium">
              Duplicate week {week} to
              <select key={week} ref={copySelect} className="min-h-12 border border-line-strong bg-paper px-3 text-[16px] font-normal rounded-xl">
                {week < weeks ? <option value="">All later weeks</option> : null}
                {Array.from({ length: weeks }, (_, i) => i + 1)
                  .filter((n) => n !== week)
                  .map((n) => (
                    <option key={n} value={n}>
                      Week {n}
                    </option>
                  ))}
              </select>
            </label>
            <Button type="button" variant="light" onClick={() => copyTo(copySelect.current!.value)}>
              Duplicate week
            </Button>
          </div>
        ) : null}
        <p role="status" className="m-0 text-[15px] font-medium text-success empty:hidden">
          {copied}
        </p>
      </div>

      <aside className="flex flex-col gap-6 self-start md:sticky md:top-24">
        {chosen && selected ? (
          <section ref={editor} aria-labelledby="selected" className="flex scroll-mt-24 animate-enter flex-col gap-4 rounded-panel border-2 border-ink bg-paper p-6">
            <h2 id="selected" className="m-0 text-[20px] font-medium">
              {chosen.title}
            </h2>
            <label className="flex flex-col gap-2 text-[15px] font-medium">
              Prescription
              <select
                value={chosen.type}
                onChange={(e) => {
                  const type = e.target.value as PrescriptionType;
                  updateItem(selected.session, selected.item, (i) => ({ ...i, type, ...startingNumbers(type) }));
                }}
                className="min-h-12 border border-line-strong bg-paper px-3 text-[16px] font-normal rounded-xl"
              >
                {(Object.keys(typeLabels) as PrescriptionType[]).map((t) => (
                  <option key={t} value={t}>
                    {typeLabels[t]}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {numberFields[chosen.type].map((f) => (
                <Input
                  key={f.key}
                  label={f.label}
                  type="number"
                  inputMode={f.step ? 'decimal' : 'numeric'}
                  step={f.step ?? '1'}
                  value={chosen[f.key] == null || Number.isNaN(chosen[f.key]) ? '' : String(chosen[f.key])}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const v = raw === '' ? (f.optional ? null : Number.NaN) : Number(raw);
                    // A load is in kg or a percent: filling one clears the other.
                    const other = v === null ? {} : f.key === 'load_kg' ? { load_pct: null } : f.key === 'load_pct' ? { load_kg: null } : {};
                    updateItem(selected.session, selected.item, (i) => ({ ...i, ...other, [f.key]: v }));
                  }}
                />
              ))}
            </div>
            {chosen.load_pct != null ? <p className="m-0 text-[14px] text-muted">Each athlete sees this in kg, from their own best lift for one rep.</p> : null}
            {prescriptionError(chosen) ? (
              <p role="alert" className="m-0 text-[14px] font-medium text-danger">
                {prescriptionError(chosen)}
              </p>
            ) : null}
            <TextArea
              label="Coach cue for athletes"
              value={chosen.cue}
              rows={2}
              maxLength={200}
              onChange={(e) => updateItem(selected.session, selected.item, (i) => ({ ...i, cue: e.target.value }))}
            />
            <button type="button" onClick={() => setSelected(null)} className="min-h-11 self-start text-[14px] underline">
              Done
            </button>
          </section>
        ) : null}

        <section aria-labelledby="library" className="flex flex-col gap-3 rounded-panel bg-mist p-6">
          <h2 id="library" className="m-0 text-[20px] font-medium">
            Drill library
          </h2>
          <p className="m-0 text-[14px] text-muted">{targetSession ? `Adding to ${sessionName(targetSession)}` : `Your first drill starts a session on day 1 of week ${week}.`}</p>
          <Input ref={search} label="Search drills" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div role="group" aria-label="Sport" className="flex flex-wrap gap-2">
            {[['all', 'All'], ...sports].map(([id, name]) => (
              <button
                key={id}
                type="button"
                aria-pressed={sport === id}
                onClick={() => setSport(id)}
                className={`inline-flex min-h-11 items-center rounded-pill px-4 text-[14px] font-medium transition-colors duration-150 ${sport === id ? 'bg-ink text-paper' : 'border border-line-strong bg-paper hover:border-ink'}`}
              >
                {name}
              </button>
            ))}
          </div>
          {/* Fixed above the phone's tabs: the session itself is usually off screen. */}
          <p role="status" className="pointer-events-none fixed inset-x-4 bottom-48 z-40 m-0 mx-auto max-w-[420px] rounded-panel bg-ink px-5 py-3 text-center text-[15px] font-medium text-paper empty:hidden md:bottom-8">
            {added}
          </p>
          <ul aria-label="Library results" className="relative m-0 flex max-h-[420px] list-none flex-col overflow-y-auto p-0">
            {found.slice(0, SHOWN).map((c) => (
              <li key={c.id} className="flex items-center gap-2 border-b border-line py-2">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-medium">{c.title}</span>
                  <span className="text-[13px] text-muted">
                    {c.mine ? 'My video · ' : ''}
                    {c.categoryName} · {c.discipline}
                  </span>
                </div>
                <button type="button" onClick={() => addItem(c)} className="min-h-11 px-3 text-[14px] font-medium underline">
                  Add<span className="sr-only"> {c.title}</span>
                </button>
              </li>
            ))}
            {!found.length ? <li className="py-2 text-[15px] text-muted">No published drills match.</li> : null}
          </ul>
          {found.length > SHOWN ? (
            <p className="m-0 text-[13px] font-medium">
              Showing {SHOWN} of {found.length}. Search or pick a sport to find the rest.
            </p>
          ) : null}
          <p className="m-0 text-[13px] text-muted">
            Published drills and your own videos.{' '}
            <a href="/coach/lessons/video" target="_blank" rel="noopener" className="font-medium underline underline-offset-4">
              Add a video<span className="sr-only"> (opens in a new tab)</span>
            </a>
            . Save your program, then reload this page to see it here.
          </p>
        </section>

      </aside>
      {/* Save and Publish stay on screen: on a phone above the tabs, on a desktop at the bottom of the side column. */}
      <div className="sticky bottom-[calc(63px+max(20px,env(safe-area-inset-bottom)))] z-20 -mx-4 flex flex-col gap-2 border-t border-line bg-paper px-4 py-3 md:bottom-4 md:col-start-2 md:mx-0 md:rounded-panel md:border md:p-4 md:shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
        {unavailable ? (
          <p className="m-0 text-[14px] font-medium text-danger">Remove the drills marked as no longer published before you save.</p>
        ) : errors.length ? (
          <p className="m-0 text-[14px] font-medium text-danger">Fix the numbers marked in red before you save.</p>
        ) : state.error && state.field !== 'title' ? (
          <p role="alert" className="m-0 text-[14px] font-medium text-danger">
            {state.error}
          </p>
        ) : null}
        {/* Side by side on a phone; stacked in the narrow side column, side by side again from xl. */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-1 xl:grid-cols-2">
          <Button type="submit" name="intent" value="save" variant="light" disabled={!hydrated || pending || errors.length > 0 || unavailable}>
            Save draft
          </Button>
          <Button type="submit" name="intent" value="publish" disabled={!hydrated || pending || errors.length > 0 || unavailable || !sessions.length}>
            Publish changes
          </Button>
        </div>
      </div>
    </form>
  );
}
