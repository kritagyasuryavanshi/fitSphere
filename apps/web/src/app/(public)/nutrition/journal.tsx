'use client';

import { Button, Input } from '@fitsphere/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { parseDecimal } from '@/lib/nutrition';
import {
  KEEP_DAYS,
  MAX_WATER_ML,
  addDays,
  addMeal,
  addWater,
  averageOf,
  checkRepeat,
  dayLabel,
  journalModes,
  lastDays,
  mealText,
  removeMeal,
  shareText,
  slotAt,
  slots,
  totalsOf,
  totalsText,
  usualMeals,
  validGoal,
  type JournalMode,
  type Meal,
  type Slot,
  type Totals,
} from '@/lib/nutrition-journal';
import { validGrams, type Filters, type Food, type Item } from '@/lib/nutrition-plate';
import { newId, type JournalStore } from './journal-store';
import { LazyDetails, Select, hint, panel, summary } from './parts';

const text = 'm-0 text-[15px]';
const title = 'm-0 text-[17px] font-semibold';
const modeHints: Record<JournalMode, string> = {
  simple: 'Only foods and amounts.',
  smart: 'Adds protein, water and a protein goal, if you want one.',
  advanced: 'Adds estimated energy, carbs and fat, your dinners side by side, and the last seven days.',
};
/** For a panel that replaces the button just pressed, so focus is not lost. */
const focusOnOpen = (el: HTMLElement | null) => el?.focus();

type Repeat = { filters: Filters; catalogue: readonly Food[]; onRepeat: (items: Item[]) => void };

/** Checks an old meal against the choices and prices of today. */
function RepeatButton({ meal, label, filters, catalogue, onRepeat, store }: Repeat & { meal: Meal; label: string; store: JournalStore }) {
  const id = useId();
  const { items, problems } = checkRepeat(meal, filters, catalogue);
  return (
    <>
      <Button
        size="small"
        variant="light"
        aria-label={`Repeat and edit ${label}`}
        aria-disabled={problems.length > 0}
        aria-describedby={problems.length ? id : undefined}
        onClick={() => {
          if (!problems.length && store.isCurrent()) onRepeat(items);
        }}
      >
        Repeat and edit
      </Button>
      {problems.length ? (
        <p id={id} className="m-0 w-full text-[14px] font-medium text-danger">
          {problems.join(' ')}
        </p>
      ) : null}
    </>
  );
}

/** Shown as a way to start only when there is history. */
export function UsualMeals({ store, ...repeat }: Repeat & { store: JournalStore }) {
  return (
    <section aria-labelledby="usual-meals" className="flex flex-col gap-3">
      <h3 id="usual-meals" className="m-0 text-[20px] font-semibold">
        Meals you log
      </h3>
      <p className={hint}>From your own journal, with the most frequent first. This is not advice on what to eat. Prices are the ones on this page now.</p>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
        {usualMeals(store.journal.meals).map(({ meal, times }, i) => (
          <li key={meal.id} className={`${panel} flex flex-wrap items-center gap-2`}>
            <p className="m-0 w-full text-[16px] font-medium">{mealText(meal)}</p>
            <p className={`${hint} w-full`}>
              Logged {times} {times === 1 ? 'time' : 'times'}, last on {dayLabel(meal.day)}
            </p>
            <RepeatButton {...repeat} store={store} meal={meal} label={`usual meal ${i + 1}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LogMeal({ plate, store, today, onDone }: { plate: Item[]; store: JournalStore; today: string; onDone: () => void }) {
  // The id is made here, so pressing "Yes, log it" twice still logs one meal.
  const [draft, setDraft] = useState<{ id: string; day: string; slot: Slot } | null>(null);
  if (!draft)
    return (
      <Button variant="volt" className="self-start" onClick={() => setDraft({ id: newId(), day: today, slot: slotAt(new Date().getHours()) })}>
        Log this meal
      </Button>
    );
  const days = [today, addDays(today, -1)];
  // The date the person picked stays the same after midnight. It is then called yesterday.
  const day = days.includes(draft.day) ? draft.day : today;
  const items: Meal['items'] = plate.map((i) => [i.food.id, i.grams]);
  const log = async () => {
    const meal: Meal = { id: draft.id, day, slot: draft.slot, items };
    if (await store.commit(addMeal(meal), `Logged as ${slots[meal.slot].toLowerCase()}, ${dayLabel(day)}.`, removeMeal(meal.id))) {
      setDraft(null);
      onDone();
    }
  };
  return (
    <div role="group" aria-labelledby="confirm-log" className="flex flex-col gap-3 rounded-card bg-mist p-4">
      <p id="confirm-log" ref={focusOnOpen} tabIndex={-1} className={`${title} outline-none`}>
        Log these foods?
      </p>
      <p className={text}>{mealText({ items })}</p>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Meal" value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as Slot })}>
          {Object.entries(slots).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select label="Day" value={day} onChange={(e) => setDraft({ ...draft, day: e.target.value })}>
          {days.map((d, i) => (
            <option key={d} value={d}>
              {i ? 'Yesterday' : 'Today'}, {dayLabel(d)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="small" variant="ink" onClick={log}>
          Yes, log it
        </Button>
        <Button
          size="small"
          variant="light"
          onClick={() => {
            setDraft(null);
            onDone();
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Meals({ meals, store, onDone, ...repeat }: Repeat & { meals: Meal[]; store: JournalStore; onDone: () => void }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {meals.map((meal) => {
        const label = `${slots[meal.slot].toLowerCase()}, ${dayLabel(meal.day)}`;
        const totals = totalsText(totalsOf([meal]), store.journal.mode);
        return (
          <li key={meal.id} className="flex flex-wrap items-center gap-2 border-b border-line py-3">
            <p className={`${text} w-full`}>
              <span className="font-medium">{slots[meal.slot]}:</span> {mealText(meal)}
              {totals ? <span className="block text-[14px] text-muted">{totals}</span> : null}
            </p>
            <RepeatButton {...repeat} store={store} meal={meal} label={label} />
            <Button
              size="small"
              variant="light"
              aria-label={`Remove ${label}`}
              onClick={async () => {
                if (await store.commit(removeMeal(meal.id), 'Meal removed.', addMeal(meal))) onDone();
              }}
            >
              Remove
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function Goal({ store }: { store: JournalStore }) {
  const { goal } = store.journal;
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      className="flex flex-col items-start gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const next = parseDecimal(typed);
        if (!validGoal(next)) {
          setError('Enter 20 to 300 g.');
          return;
        }
        setError('');
        if (await store.commit((j) => ({ ...j, goal: next }), 'Goal set.', (j) => ({ ...j, goal }))) setTyped((now) => (now === typed ? '' : now));
      }}
    >
      <Input label="My own protein goal (g a day, optional)" inputMode="decimal" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} error={error || undefined} />
      <p className={hint}>{goal === null ? 'No goal set. We do not suggest one here.' : `Your goal: ${goal} g a day.`}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="small" variant="light">
          Set goal
        </Button>
        <Button
          size="small"
          variant="light"
          aria-disabled={goal === null}
          onClick={() => {
            if (goal !== null) store.commit((j) => ({ ...j, goal: null }), 'Goal removed.', (j) => ({ ...j, goal }));
          }}
        >
          Remove goal
        </Button>
      </div>
    </form>
  );
}

function Water({ store, today }: { store: JournalStore; today: string }) {
  const ml = store.journal.water[today];
  return (
    <div className="flex flex-col gap-2">
      <p className={text}>Water today: {ml === undefined ? 'unknown, nothing logged' : `${ml} ml logged`}</p>
      <div className="flex flex-wrap gap-2">
        {[250, 500].map((n) => {
          const tooMuch = (ml ?? 0) + n > MAX_WATER_ML;
          return (
            <Button
              key={n}
              size="small"
              variant="light"
              aria-disabled={tooMuch}
              onClick={() => {
                if (!tooMuch) store.commit(addWater(today, n), `${n} ml of water logged for ${dayLabel(today)}.`, addWater(today, -n));
              }}
            >
              Log {n} ml of water
            </Button>
          );
        })}
      </div>
    </div>
  );
}

const cell = 'border-b border-line px-2 py-2 text-right first:pl-0 first:text-left';

function Dinners({ store, plate }: { store: JournalStore; plate: Item[] | null }) {
  const dinners = store.journal.meals
    .filter((m) => m.slot === 'dinner')
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, 3);
  const rows: { key: string; label: string; totals: Totals }[] = [
    ...(plate?.length ? [{ key: 'plate', label: 'My plate now', totals: totalsOf([{ items: plate.map((i) => [i.food.id, i.grams]) }]) }] : []),
    ...dinners.map((m) => ({ key: m.id, label: dayLabel(m.day), totals: totalsOf([m]) })),
  ];
  return (
    <div className="flex flex-col gap-2">
      <h4 className={title}>Compare dinners</h4>
      {dinners.length && rows.length > 1 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <caption className="sr-only">Your last dinners and the plate you have now, in estimated amounts</caption>
              <thead>
                <tr>
                  {['Dinner', 'kcal', 'Protein', 'Carbs', 'Fat'].map((h) => (
                    <th key={h} scope="col" className={`${cell} font-medium`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ key, label, totals: t }) => (
                  <tr key={key}>
                    <th scope="row" className={`${cell} font-medium`}>
                      {label}
                      {t.partial ? ' (part unknown)' : ''}
                    </th>
                    <td className={cell}>{Math.round(t.kcal)}</td>
                    {[t.protein, t.carbs, t.fat].map((g, i) => (
                      <td key={i} className={cell}>
                        {Math.round(g)} g
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={hint}>These are differences only. None is the right one.</p>
        </>
      ) : (
        <p className={hint}>Log two dinners, or one and put foods on your plate, to compare them.</p>
      )}
    </div>
  );
}

function Week({ store, today }: { store: JournalStore; today: string }) {
  const days = lastDays(store.journal, today, 7);
  const average = averageOf(days);
  return (
    <div className="flex flex-col gap-2">
      <h4 className={title}>Last seven days</h4>
      <ul aria-label="Last seven days" className="m-0 flex list-none flex-col gap-2 p-0">
        {days.map((d) => (
          <li key={d.day} className={text}>
            <span className="font-medium">{dayLabel(d.day)}:</span> {d.totals ? totalsText(d.totals, 'advanced') : 'food unknown'}, {d.ml === null ? 'water unknown' : `${d.ml} ml water`}
          </li>
        ))}
      </ul>
      <p className={text}>{average ? `Average of the ${average.days} ${average.days === 1 ? 'day' : 'days'} with food logged: ${totalsText(average.totals, 'advanced')}.` : 'No food logged in these days.'}</p>
      <p className={hint}>Days with nothing logged are unknown and are not counted. A day with only some meals logged reads low.</p>
    </div>
  );
}

function Share({ store, today }: { store: JournalStore; today: string }) {
  const [count, setCount] = useState<1 | 7>(1);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState('');
  // The one string that is shown, shared and copied.
  const preview = shareText(store.journal, today, count);

  async function send(how: 'share' | 'copy') {
    if (!store.isCurrent()) return;
    setResult('');
    try {
      if (how === 'share') await navigator.share({ text: preview });
      else await navigator.clipboard.writeText(preview);
      setResult(how === 'share' ? 'Passed to the app you picked.' : 'Copied. Paste it where you want.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') setResult('Cancelled. Nothing was shared.');
      else setResult(how === 'share' ? 'Your device could not share this. Copy the text instead.' : 'Your browser could not copy this. Select the text above and copy it.');
    }
  }

  return (
    <details>
      <summary className={summary}>Share with a coach</summary>
      <div className="mt-2 flex flex-col items-start gap-3">
        <p className={text}>You send a copy yourself, with an app on your device. FitSphere does not get it, and your coach gets no access to your journal. You cannot take back a copy after you share it.</p>
        <Select
          label="What to share"
          value={count}
          onChange={(e) => {
            setCount(e.target.value === '7' ? 7 : 1);
            setResult('');
          }}
        >
          <option value={1}>Today</option>
          <option value={7}>Last seven days</option>
        </Select>
        <Button size="small" variant="light" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide the text' : 'See the text first'}
        </Button>
        {open ? (
          <>
            <pre role="region" tabIndex={0} aria-label="Text to share" className="m-0 max-h-80 w-full overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-mist p-3 font-sans text-[14px]">
              {preview}
            </pre>
            <div className="flex flex-wrap gap-2">
              {typeof navigator.share === 'function' ? (
                <Button size="small" variant="ink" onClick={() => send('share')}>
                  Share this text
                </Button>
              ) : null}
              <Button size="small" variant="light" onClick={() => send('copy')}>
                Copy this text
              </Button>
            </div>
          </>
        ) : null}
        <p role="status" className={`${text} empty:hidden`}>
          {result}
        </p>
      </div>
    </details>
  );
}

function Settings({ store, onDone }: { store: JournalStore; onDone: () => void }) {
  const { journal, saving } = store;
  const [erasing, setErasing] = useState(false);
  return (
    <LazyDetails title="Journal settings">
      {(opened) => opened ? (
      <div className="mt-2 flex flex-col items-start gap-4">
        <div role="group" aria-label="How much to show" className="flex flex-wrap gap-2">
          {(Object.keys(journalModes) as JournalMode[]).map((mode) => (
            <Button
              key={mode}
              size="small"
              variant={journal.mode === mode ? 'ink' : 'light'}
              aria-pressed={journal.mode === mode}
              onClick={() => {
                if (journal.mode !== mode) store.commit((j) => ({ ...j, mode }), `${journalModes[mode]} view is on.`);
              }}
            >
              {journalModes[mode]}
            </Button>
          ))}
        </div>
        <p className={hint}>{modeHints[journal.mode]}</p>
        {journal.mode === 'simple' ? null : <Goal store={store} />}

        <h4 className={title}>Keep my journal in this browser</h4>
        <ul className={`${text} flex flex-col gap-1 pl-5`}>
          <li>
            It keeps your meals, amounts, water, protein goal and this view, with any food names and pack values you type. Each time you change your journal, days before the last {KEEP_DAYS} are removed. Nothing is removed while you make no changes, so older days can stay until then or until you erase them.
          </li>
          <li>It never keeps your body weight, budget, prices or foods you leave out.</li>
          <li>It is not encrypted. Anyone who can use this browser may be able to see it. Do not turn it on if you share this device.</li>
          <li>It comes back when you open this page again. Private windows and browser cleaning can remove it.</li>
          <li>
            {store.signedIn
              ? 'This page shows it only while you are signed in to this account. Signing out hides it but does not erase it. Erase it here before you sign out for good or delete your account.'
              : 'You are signed out, so this page shows it to anyone who opens it signed out. Each account has its own separate journal.'}
          </li>
        </ul>
        {saving ? (
          <p className={`${text} font-medium`}>Saving is on.</p>
        ) : store.damaged ? (
          <p className={`${text} font-medium text-danger`}>We cannot read the journal saved in this browser. Erase it to start again.</p>
        ) : store.canSave ? (
          <Button
            size="small"
            variant="ink"
            onClick={async () => {
              await store.startSaving();
              onDone();
            }}
          >
            Save in this browser
          </Button>
        ) : (
          <p className={`${text} font-medium`}>We cannot tell which account is signed in, so saving is not available. Your journal still works until you close this page.</p>
        )}

        {erasing ? (
          <div role="group" aria-labelledby="confirm-erase" className="flex w-full flex-col items-start gap-3 rounded-card bg-mist p-4">
            <p id="confirm-erase" ref={focusOnOpen} tabIndex={-1} className={`${title} outline-none`}>
              Erase all of this journal and stop saving?
            </p>
            <p className={text}>You cannot undo this. Copies you shared stay where you sent them.</p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="small"
                variant="danger"
                onClick={async () => {
                  // If it fails, focus still moves to the title, next to the message that says why.
                  await store.erase();
                  setErasing(false);
                  onDone();
                }}
              >
                Yes, erase
              </Button>
              <Button
                size="small"
                variant="light"
                onClick={() => {
                  setErasing(false);
                  onDone();
                }}
              >
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <Button size="small" variant="light" onClick={() => setErasing(true)}>
            Erase my journal
          </Button>
        )}
      </div>
      ) : (
        <p className={hint}>
          These settings need JavaScript. Your journal is saved only if you turn on saving. It then stays in this browser and is not sent to FitSphere. It is not encrypted, so do not turn on saving if you share this device. Signing out does not erase it.
        </p>
      )}
    </LazyDetails>
  );
}

/** `plate` is null when its grams need correcting. Nothing is logged until the person confirms. */
export function Journal({ store, today, plate, ...repeat }: Repeat & { store: JournalStore; today: string; plate: Item[] | null }) {
  const { journal, saving } = store;
  const { mode, goal } = journal;
  // Counts actions that remove the pressed button, so focus moves to the title and is not lost.
  const [moved, setMoved] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moved) heading.current?.focus();
  }, [moved]);
  const onDone = () => setMoved((n) => n + 1);

  const mine = journal.meals.filter((m) => m.day === today);
  const earlier = journal.meals.filter((m) => m.day !== today).sort((a, b) => b.day.localeCompare(a.day));
  const earlierDays = [...new Set(earlier.map((m) => m.day))];
  const totals = mine.length ? totalsOf(mine) : null;

  return (
    <section aria-labelledby="journal" className={`${panel} flex flex-col gap-4`}>
      <div>
        <h3 id="journal" ref={heading} tabIndex={-1} className="m-0 scroll-mt-24 text-[20px] font-semibold outline-none">
          Food journal
        </h3>
        <p className={hint}>{saving ? 'Saved in this browser. Not sent to FitSphere.' : 'Optional. It is gone when you close or reload this page, unless you turn on saving.'}</p>
      </div>

      {/* Empty until the browser gives the date. */}
      {today && plate?.length && plate.every((i) => validGrams(i.grams)) ? <LogMeal plate={plate} store={store} today={today} onDone={onDone} /> : null}
      <p role="status" className={`${text} empty:hidden`}>
        {store.notice}
      </p>
      {store.canUndo ? (
        <Button
          size="small"
          variant="light"
          className="self-start"
          onClick={async () => {
            await store.undo();
            onDone();
          }}
        >
          Undo last journal change
        </Button>
      ) : null}
      {store.leftover ? (
        <div className="flex flex-col items-start gap-2">
          <p className={text}>Food or water you logged in this tab is not in your saved history.</p>
          <Button
            size="small"
            variant="light"
            onClick={async () => {
              await store.saveLeftover();
              onDone();
            }}
          >
            Save it too
          </Button>
        </div>
      ) : null}

      {today && (journal.meals.length || mode !== 'simple') ? (
        <div className="flex flex-col gap-3">
          <h4 className={title}>Today, {dayLabel(today)}</h4>
          {mine.length ? <Meals {...repeat} meals={mine} store={store} onDone={onDone} /> : <p className={text}>No food logged.</p>}
          {totals && mode !== 'simple' ? (
            <p className={`${text} font-medium`}>
              Logged today: {totalsText(totals, mode)}
              {goal === null ? '' : `. Your own goal: ${goal} g protein`}
            </p>
          ) : null}
          {mode === 'simple' ? null : <Water store={store} today={today} />}
          {mode === 'advanced' ? (
            <>
              <Dinners store={store} plate={plate} />
              <Week store={store} today={today} />
            </>
          ) : null}
        </div>
      ) : null}

      <div>
        {earlier.length ? (
          <details>
            <summary className={summary}>
              Earlier days ({earlierDays.length})
            </summary>
            {earlierDays.map((day) => (
              <div key={day} className="mt-2">
                <h4 className={title}>{dayLabel(day)}</h4>
                <Meals {...repeat} meals={earlier.filter((m) => m.day === day)} store={store} onDone={onDone} />
              </div>
            ))}
          </details>
        ) : null}
        {today && (journal.meals.length || Object.keys(journal.water).length) ? <Share store={store} today={today} /> : null}
        <Settings store={store} onDone={onDone} />
      </div>
    </section>
  );
}
