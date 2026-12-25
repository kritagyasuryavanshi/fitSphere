'use client';

import { Button, Checkbox, Input } from '@fitsphere/ui';
import { useLayoutEffect, useRef, useState } from 'react';
import { parseEntry } from '@/lib/food-entry';
import { cofid, logFood, logFoods } from '@/lib/log-foods';
import { parseDecimal } from '@/lib/nutrition';
import {
  KEEP_DAYS,
  MAX_WATER_ML,
  addDays,
  addMeal,
  addWater,
  cleanName,
  dayLabel,
  knownTotal,
  mealText,
  ownFood,
  ownFoodId,
  recentMeals,
  removeMeal,
  slotAt,
  slots,
  type Meal,
  type Slot,
} from '@/lib/nutrition-journal';
import { foods, isExcluded, measureText, portion, validGrams } from '@/lib/nutrition-plate';
import { newId, type JournalStore } from './journal-store';
import { FoodOptions, FoodPicker, Select, hint, panel, summary } from './parts';

const EXAMPLE = '2 roti, dal, 100g paneer';
const CUP_ML = 250;
const title = 'm-0 scroll-mt-24 text-[20px] font-semibold outline-none';
const text = 'm-0 text-[15px]';
const warning = 'm-0 text-[15px] font-medium text-danger';

/** The choice for a food that is not in our list. No food has this id. */
const OWN = 'own';
/** Amounts stay as typed text, so a half-typed number is never replaced. `id` is empty until the person picks a food. */
type Row = { key: number; from: string; id: string; grams: string; name: string; protein: string; kcal: string; note: string; /** The person is entering their own pack for a food we know. */ pack: boolean };
type Draft = { id: string; slot: Slot; day: string; rows: Row[]; left: string };
type NewRow = Partial<Omit<Row, 'key'>>;

/** For the person's own foods and recipes we do not know every ingredient, so they count as a match too. */
function mayHave(row: Row, exclude: readonly string[]): boolean {
  const food = foodIn(row);
  if (food) return isExcluded(food, exclude);
  const allergens = logFood(row.id)?.allergens;
  return row.id !== '' && (!allergens || allergens.some((a) => exclude.includes(a)));
}

/** Null when blank, undefined when it is not a number in range. */
function optional(typed: string, max: number): number | null | undefined {
  if (!typed.trim()) return null;
  const n = parseDecimal(typed);
  return n !== undefined && n >= 0 && n <= max ? n : undefined;
}

const foodIn = (row: Row) => foods.find((f) => f.id === row.id);
const gramsIn = (row: Row) => parseDecimal(row.grams);
const labelOf = (row: Row) => (foodIn(row) ?? logFood(row.id))?.name ?? (cleanName(row.name) || row.from);

function problemIn(row: Row): string {
  if (!row.id) return 'Choose a food, or keep your own words.';
  if (row.id === OWN) {
    if (!cleanName(row.name)) return 'Enter a name for this food.';
    if (optional(row.protein, 100) === undefined) return 'Protein must be from 0 to 100 g, or blank.';
    if (optional(row.kcal, 900) === undefined) return 'Calories must be from 0 to 900, or blank.';
  }
  return validGrams(gramsIn(row)) ? '' : 'Enter 1 to 1000 g.';
}

/** Only for a row with no problem. */
const itemIn = (row: Row): Meal['items'][number] => [
  row.id === OWN ? ownFoodId({ name: row.name, protein: optional(row.protein, 100) ?? null, kcal: optional(row.kcal, 900) ?? null }) : row.id,
  gramsIn(row)!,
];

/** What the person typed, as rows to check. Foods read as "no rice" are left out and named. */
function readMeal(typed: string): { rows: NewRow[]; left: string } {
  const found = parseEntry(typed, 'log');
  const rows = found
    .filter((e) => !e.out)
    .map((e): NewRow => {
      if (e.own) return { from: e.text, id: OWN, name: e.own.name, grams: e.own.grams === undefined ? '' : String(e.own.grams) };
      const food = foods.find((f) => f.id === e.id);
      if (food && e.portion !== undefined) return { from: e.text, id: e.id, grams: String(e.portion), note: `You gave no amount, so this is one portion: ${measureText(portion(food))}. Change it if you had more or less.` };
      return { from: e.text, id: e.id, grams: e.grams === undefined ? '' : String(e.grams), note: e.notes.join(' ') };
    });
  return { rows, left: found.filter((e) => e.out).map((e) => `“${e.text}”`).join(', ') };
}

/** An old meal, as rows to check. A food we no longer have must be chosen again. */
const rowsOf = (meal: Meal): NewRow[] =>
  meal.items.map(([id, amount]) => {
    const grams = String(amount);
    const own = ownFood(id);
    if (own) return { from: own.name, id: OWN, grams, name: own.name, protein: own.protein === null ? '' : String(own.protein), kcal: own.kcal === null ? '' : String(own.kcal) };
    const food = foods.find((f) => f.id === id) ?? logFood(id);
    return food ? { from: food.name, id, grams } : { from: 'a food not in our list now', grams };
  });

const focusOnOpen = (el: HTMLElement | null) => el?.focus();
const round = (n: number | null, unit = '') => (n === null ? null : `${Math.round(n)}${unit}`);

/** "12 g protein, 434 calories". Says which values are missing, so a low total is not read as the full one. */
function countText(meals: readonly Pick<Meal, 'items'>[]) {
  const [protein, kcal] = [knownTotal(meals, 'protein'), knownTotal(meals, 'kcal')];
  const known = [protein.amount === null ? '' : `${round(protein.amount)} g protein`, kcal.amount === null ? '' : `${round(kcal.amount)} calories`].filter(Boolean);
  return known.length ? `About ${known.join(', ')}` : 'Protein and calories not known';
}
function MissingNote({ meals }: { meals: readonly Pick<Meal, 'items'>[] }) {
  const missing = (['protein', 'kcal'] as const).flatMap((key) => {
    const { unknown } = knownTotal(meals, key);
    return unknown ? [`${key === 'protein' ? 'protein' : 'calories'} for ${unknown} ${unknown === 1 ? 'food' : 'foods'}`] : [];
  });
  return missing.length ? <p className={hint}>Not counted: {missing.join(', ')}. The real total can be higher.</p> : null;
}

function ReviewRow({ row, excluded, tried, onEdit, onRemove }: { row: Row; excluded: boolean; tried: boolean; onEdit: (patch: Partial<Row>) => void; onRemove: () => void }) {
  const food = foodIn(row);
  const reference = logFood(row.id);
  const grams = gramsIn(row);
  const name = labelOf(row);
  const problem = problemIn(row);
  const badGrams = !validGrams(grams) && (tried || row.grams.trim() !== '');
  return (
    <li className="flex flex-col gap-2 border-b border-line py-4 first:pt-0">
      <div className="flex items-end gap-2">
        <Select
          label={`Food for “${row.from}”`}
          value={row.id}
          onChange={(e) => {
            const next = foods.find((f) => f.id === e.target.value);
            // Grams that belonged to another food in our list go. A weight typed for unknown words stays.
            const grams = food && next ? String(next.grams) : (food || reference) && logFood(e.target.value) ? '' : row.grams;
            onEdit({ id: e.target.value, note: '', name: row.name || row.from, grams, pack: false });
          }}
        >
          <option value="">Choose a food</option>
          <option value={OWN}>{row.pack ? 'My pack' : 'Not in the list'}: {cleanName(row.name) || row.from}</option>
          <FoodOptions list={foods} more={logFoods} />
        </Select>
        <label className="flex w-24 flex-none flex-col gap-2 text-[15px] font-medium">
          Grams
          <input
            aria-label={`Grams of ${name}`}
            aria-invalid={badGrams || undefined}
            inputMode="decimal"
            autoComplete="off"
            value={row.grams}
            onChange={(e) => onEdit({ grams: e.target.value, note: '' })}
            className={`box-border min-h-12 w-full rounded-xl bg-paper px-3 text-right text-[16px] font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${badGrams ? 'border-2 border-danger' : 'border border-line-strong'}`}
          />
        </label>
      </div>
      {row.note ? <p className={text}>{row.note}</p> : null}
      {food ? <p className={hint}>{validGrams(grams) ? `About ${measureText({ food, grams })}` : `One portion is ${measureText(portion(food))}, about ${food.grams} g.`}</p> : null}
      {reference ? (
        <p className={hint}>
          UK reference estimate: {reference.protein} g protein and {reference.kcal} calories in 100 g. Yours can differ.{' '}
          <a href={cofid.url} className="underline underline-offset-4">
            CoFID 2021, food {reference.code}
          </a>
        </p>
      ) : null}
      {row.id === OWN ? (
        <div className="flex flex-col gap-2 rounded-card bg-mist p-3">
          <p className={text}>{row.pack ? 'Enter the values for 100 g from your pack. A blank value is not counted.' : 'We have no food values for this. Choose the closest food above, or keep it under your own name.'}</p>
          <Input label="Name" autoComplete="off" spellCheck={false} maxLength={60} value={row.name} onChange={(e) => onEdit({ name: e.target.value })} />
          <details open={row.pack || undefined}>
            <summary className={summary}>Add values from the pack (optional)</summary>
            <div className="mt-1 grid grid-cols-2 items-end gap-3">
              <Input label="Protein in 100 g" autoFocus={row.pack} inputMode="decimal" autoComplete="off" value={row.protein} onChange={(e) => onEdit({ protein: e.target.value })} />
              <Input label="Calories in 100 g" inputMode="decimal" autoComplete="off" value={row.kcal} onChange={(e) => onEdit({ kcal: e.target.value })} />
            </div>
          </details>
        </div>
      ) : null}
      {excluded && (food || reference) ? <p className={warning}>{name} has, or may have, something you leave out.</p> : null}
      {tried && problem ? <p className={warning}>{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        {food && !validGrams(grams) ? (
          <Button size="small" variant="light" aria-label={`Use one portion of ${name}`} onClick={() => onEdit({ grams: String(food.grams), note: '' })}>
            Use one portion
          </Button>
        ) : null}
        {reference ? (
          <Button size="small" variant="light" aria-label={`Use my pack values for ${name}`} onClick={() => onEdit({ id: OWN, name: reference.name, note: '', pack: true })}>
            Use my pack values
          </Button>
        ) : null}
        <button type="button" className="min-h-11 cursor-pointer text-[14px] underline underline-offset-4" aria-label={`Remove ${name} from this meal`} onClick={onRemove}>
          Remove
        </button>
      </div>
    </li>
  );
}

/** Nothing is logged until the person presses Save meal. Budget, time and diet are for planning, so they are not used here. */
function Review({ draft, today, exclude, onChange, onAdd, onBack, onSave }: { draft: Draft; today: string; exclude: readonly string[]; onChange: (draft: Draft) => void; onAdd: (row: NewRow) => void; onBack: () => void; onSave: (meal: Meal) => Promise<void> }) {
  const [pending, setPending] = useState(false);
  async function submit() {
    if (pending) return;
    setTried(true);
    if (!ready || !safe) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    setPending(true);
    try {
      await onSave({ id: draft.id, day, slot: draft.slot, items });
    } finally {
      window.removeEventListener('beforeunload', warn);
      setPending(false);
    }
  }
  const [tried, setTried] = useState(false);
  const [checked, setChecked] = useState('');
  const { rows } = draft;
  const ready = rows.length > 0 && rows.every((row) => !problemIn(row));
  // With foods to leave out, a match or a food we know nothing about needs a clear yes. A changed list needs a new one.
  const risky = exclude.length ? rows.filter((row) => mayHave(row, exclude)) : [];
  const risk = risky.length ? [...exclude, '/', ...risky.map((row) => `${row.id} ${row.name}`)].join('|') : '';
  const safe = !risk || checked === risk;
  const days = [today, addDays(today, -1)];
  // The day the person picked stays the same after midnight.
  const day = days.includes(draft.day) ? draft.day : today;
  const items = rows.filter((row) => !problemIn(row)).map(itemIn);

  return (
    <section aria-labelledby="check-meal" className={panel}>
      <fieldset disabled={pending} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
        <div>
          <h2 id="check-meal" ref={focusOnOpen} tabIndex={-1} className={title}>
            Check your meal
          </h2>
          <p className={hint}>Amounts are estimates. Oil, ghee or salt that you add is not counted.{draft.left ? ` Left out: ${draft.left}.` : ''}</p>
        </div>
        <ul className="m-0 flex list-none flex-col p-0 empty:hidden">
          {rows.map((row) => (
            <ReviewRow
              key={row.key}
              row={row}
              tried={tried}
              excluded={risky.includes(row)}
              onEdit={(patch) => onChange({ ...draft, rows: rows.map((r) => (r.key === row.key ? { ...r, ...patch } : r)) })}
              onRemove={() => onChange({ ...draft, rows: rows.filter((r) => r.key !== row.key) })}
            />
          ))}
        </ul>
        <FoodPicker label="Add another food" action="Add" grey list={foods} onPick={(f) => onAdd({ from: f.name, id: f.id, grams: String(f.grams) })} more={logFoods} onPickMore={(f) => onAdd({ from: f.name, id: f.id, note: 'How much? Enter the grams.' })} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Meal" value={draft.slot} onChange={(e) => onChange({ ...draft, slot: e.target.value as Slot })}>
            {Object.entries(slots).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select label="Day" value={day} onChange={(e) => onChange({ ...draft, day: e.target.value })}>
            {days.map((d, i) => (
              <option key={d} value={d}>
                {i ? 'Yesterday' : 'Today'}, {dayLabel(d)}
              </option>
            ))}
          </Select>
        </div>
        {items.length ? (
          <div>
            <p className="m-0 text-[17px] font-semibold">{countText([{ items }])}</p>
            <MissingNote meals={[{ items }]} />
          </div>
        ) : null}
        {risk ? (
          <div className="rounded-card bg-danger-soft p-4">
            <p className={warning}>Allergy check: {risky.map(labelOf).join(', ')}. This may have a food you leave out. We only know the main allergens, so check the label.</p>
            <Checkbox label="I checked. Log it anyway." checked={safe} onChange={(e) => setChecked(e.target.checked ? risk : '')} />
          </div>
        ) : null}
        <p role="alert" className={`${warning} empty:hidden`}>
          {tried && !ready ? (rows.length ? 'Fix the marked foods first.' : 'Add a food first.') : tried && !safe ? 'Confirm the allergy check first.' : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="volt" onClick={submit}>
            {pending ? 'Saving…' : 'Save meal'}
          </Button>
          <Button variant="light" onClick={onBack}>
            Back
          </Button>
        </div>
      </fieldset>
      {pending ? <p role="status" className={hint}>Saving your meal. Keep this page open.</p> : null}
    </section>
  );
}

function Totals({ store, today, meals }: { store: JournalStore; today: string; meals: Meal[] }) {
  const { goal, water } = store.journal;
  const ml = water[today];
  const protein = round(knownTotal(meals, 'protein').amount, ' g');
  const calories = round(knownTotal(meals, 'kcal').amount);
  const missing = meals.length ? 'Not known' : '–';
  const tooMuch = (ml ?? 0) + CUP_ML > MAX_WATER_ML;
  return (
    <>
      <dl className="m-0 grid grid-cols-3 gap-2">
        {(
          [
            ['Protein', protein ?? missing],
            ['Calories', calories ?? missing],
            ['Water', ml === undefined ? '–' : `${ml} ml`],
          ] as const
        ).map(([name, value]) => (
          <div key={name} className="flex flex-col gap-1 rounded-card bg-mist p-3">
            <dt className="text-[14px] text-muted">{name}</dt>
            <dd className="m-0 text-[20px] font-semibold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>
      <MissingNote meals={meals} />
      {goal === null ? null : <p className={hint}>Your own goal: {goal} g protein.</p>}
      <Button
        size="small"
        variant="light"
        className="self-start"
        aria-label={`Add ${CUP_ML} ml of water`}
        aria-disabled={tooMuch}
        onClick={() => {
          if (!tooMuch) store.commit(addWater(today, CUP_ML), `${CUP_ML} ml of water added.`, addWater(today, -CUP_ML));
        }}
      >
        + {CUP_ML} ml water
      </Button>
    </>
  );
}

/** Says where meals are kept, and offers to keep them. Erasing and the full facts are in Journal settings. */
function Keep({ store }: { store: JournalStore }) {
  if (store.damaged) return <p className={warning}>We cannot read the meals saved in this browser. To start again, open More tools, then Journal settings, and erase them.</p>;
  return (
    <div className="flex flex-col items-start gap-2">
      <p className={hint}>
        {store.saving ? 'Kept in this browser only, and not sent to FitSphere. To erase it, open More tools, then Journal settings.' : 'Your meals are gone when you close or reload this page.'}
      </p>
      {store.saving || !store.canSave ? null : (
        <>
          <Button size="small" variant="light" onClick={() => store.startSaving()}>
            Keep my meals in this browser
          </Button>
          <p className={hint}>For {KEEP_DAYS} days. Not encrypted, and not erased when you sign out, so do not turn it on if you share this device.</p>
        </>
      )}
      {store.leftover ? (
        <Button size="small" variant="light" onClick={() => store.saveLeftover()}>
          Also keep what I logged before
        </Button>
      ) : null}
    </div>
  );
}

/** Type a meal, check it, save it. `quiet` is on while the person works in More tools, which shows its own messages. */
export function MealLog({ store, today, exclude, quiet }: { store: JournalStore; today: string; exclude: readonly string[]; quiet: boolean }) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const nextKey = useRef(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // Counts changes that remove the pressed button, so focus moves on and is not lost.
  const [back, setBack] = useState(0);
  const [done, setDone] = useState(0);
  useLayoutEffect(() => {
    if (back) box.current?.focus();
  }, [back]);
  useLayoutEffect(() => {
    if (done) heading.current?.focus();
  }, [done]);

  const { meals, water } = store.journal;
  const mine = meals.filter((m) => m.day === today);
  const recent = recentMeals(meals);
  const earlier = [...new Set([...meals.map((m) => m.day), ...Object.keys(water)])].filter((day) => day !== today).sort().reverse();

  const withKey = (row: NewRow): Row => ({ from: '', id: '', grams: '', name: '', protein: '', kcal: '', note: '', pack: false, ...row, key: nextKey.current++ });
  // The id is made here, so pressing Save meal twice still logs one meal.
  const open = (rows: NewRow[], left = '') => setDraft({ id: newId(), slot: slotAt(new Date().getHours()), day: today, rows: rows.map(withKey), left });

  async function save(meal: Meal) {
    const message = store.saving ? 'Meal saved.' : 'Meal saved until you close or reload this page.';
    if (!(await store.commit(addMeal(meal), message, removeMeal(meal.id)))) return;
    setDraft(null);
    setTyped('');
    setDone((n) => n + 1);
  }
  async function remove(meal: Meal) {
    if (await store.commit(removeMeal(meal.id), 'Meal removed.', addMeal(meal))) setDone((n) => n + 1);
  }

  const line = (meal: Meal) => (
    <p className={`${text} min-w-0 flex-1 break-words`}>
      <span className="font-medium">{slots[meal.slot]}:</span> {mealText(meal)}
      <span className="block text-[14px] text-muted">{countText([meal])}</span>
    </p>
  );
  const removeButton = (meal: Meal) => (
    <Button size="small" variant="light" aria-label={`Remove ${slots[meal.slot].toLowerCase()}: ${mealText(meal)}`} onClick={() => remove(meal)}>
      Remove
    </Button>
  );

  return (
    <>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="flex min-w-0 flex-col gap-3">
        {draft ? (
          <Review
            key={draft.id}
            draft={draft}
            today={today}
            exclude={exclude}
            onChange={setDraft}
            onAdd={(row) => setDraft({ ...draft, rows: [...draft.rows, withKey(row)] })}
            onBack={() => {
              setDraft(null);
              setBack((n) => n + 1);
            }}
            onSave={save}
          />
        ) : (
          <form
            className={`${panel} flex flex-col gap-3`}
            onSubmit={(e) => {
              e.preventDefault();
              const { rows, left } = readMeal(typed);
              setError(rows.length ? '' : `We found no food. Try “${EXAMPLE}”.`);
              if (rows.length) open(rows, left);
            }}
          >
            {/* Named by the page title. Browser spell check can send text to a server, so it is off. */}
            <textarea
              ref={box}
              aria-labelledby="log-title"
              aria-describedby="log-hint"
              rows={3}
              maxLength={1000}
              spellCheck={false}
              autoComplete="off"
              placeholder={EXAMPLE}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="box-border w-full rounded-xl border border-line-strong bg-paper px-3.5 py-3 text-[18px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            />
            <p id="log-hint" className={hint}>
              Example: {EXAMPLE}. English, Hindi or Hinglish.
            </p>
            <p role="alert" className={`${warning} empty:hidden`}>
              {error}
            </p>
            <Button type="submit" variant="volt" className="w-full sm:w-auto sm:self-start">
              Review meal
            </Button>
          </form>
        )}
        <p role="status" className={`${text} empty:hidden`}>
          {quiet ? '' : store.notice}
        </p>
        {store.canUndo && !quiet ? (
          <Button
            size="small"
            variant="light"
            className="self-start"
            onClick={async () => {
              await store.undo();
              setDone((n) => n + 1);
            }}
          >
            Undo
          </Button>
        ) : null}
      </div>

      <section aria-labelledby="log-today" className={`${panel} flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1`}>
        <h2 id="log-today" ref={heading} tabIndex={-1} className={title}>
          Today
        </h2>
        <Totals store={store} today={today} meals={mine} />
        {mine.length ? (
          <ul aria-label="Meals today" className="m-0 flex list-none flex-col p-0">
            {mine.map((meal) => (
              <li key={meal.id} className="flex items-start gap-3 border-t border-line py-3">
                {line(meal)}
                {removeButton(meal)}
              </li>
            ))}
          </ul>
        ) : (
          <p className={text}>No meals yet today.</p>
        )}
        <Keep store={store} />
      </section>

      {recent.length || earlier.length ? (
        <div className="flex min-w-0 flex-col gap-5">
          {recent.length ? (
            <section aria-labelledby="recent-meals" className={panel}>
              <h2 id="recent-meals" className={title}>
                Recent meals
              </h2>
              <ul className="m-0 mt-2 flex list-none flex-col p-0">
                {recent.map((meal) => (
                  <li key={meal.id} className="flex items-center gap-3 border-t border-line py-3">
                    <p className={`${text} min-w-0 flex-1 break-words`}>{mealText(meal)}</p>
                    <Button size="small" variant="light" aria-label={`Repeat: ${mealText(meal)}`} onClick={() => open(rowsOf(meal))}>
                      Repeat
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {earlier.length ? (
            <details className={panel}>
              <summary className={summary}>
                History ({earlier.length} {earlier.length === 1 ? 'day' : 'days'})
              </summary>
              {earlier.map((day) => {
                const list = meals.filter((m) => m.day === day);
                return (
                  <div key={day} className="mt-3">
                    <h3 className="m-0 text-[16px] font-semibold">{dayLabel(day)}</h3>
                    <p className={hint}>{[list.length ? countText(list) : 'No food logged', water[day] === undefined ? '' : `${water[day]} ml water`].filter(Boolean).join(', ')}</p>
                    <ul className="m-0 flex list-none flex-col p-0 empty:hidden">
                      {list.map((meal) => (
                        <li key={meal.id} className="flex items-start gap-3 border-b border-line py-3">
                          {line(meal)}
                          {removeButton(meal)}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
    <p className={`${hint} mt-5`}>
      Food values: USDA FoodData Central. Foods marked UK reference: Public Health England,{' '}
      <a href={cofid.url} className="underline underline-offset-4">
        Composition of Foods Integrated Dataset 2021
      </a>
      . Contains public sector information licensed under the{' '}
      <a href={cofid.licence} className="underline underline-offset-4">
        Open Government Licence v3.0
      </a>
      .
    </p>
    </>
  );
}
