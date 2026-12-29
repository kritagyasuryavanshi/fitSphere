'use client';

import { Button, Checkbox, Input } from '@fitsphere/ui';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { eyebrow, h2 } from '@/components/type';
import { parseDecimal } from '@/lib/nutrition';
import {
  allergens,
  cookMinutes,
  costPaise,
  equipmentLabels,
  fits,
  foods,
  formatRupees,
  measureText,
  notesFor,
  plateMinutes,
  plateTotals,
  portion,
  proteinPerRupee,
  suggestPlates,
  swapBasis,
  swapsFor,
  thaliFix,
  toPaise,
  validBudget,
  validGrams,
  withPrices,
  type Context,
  type Diet,
  type Equipment,
  type Filters,
  type Item,
  type Sort,
} from '@/lib/nutrition-plate';
import { useHydrated } from '@/lib/use-hydrated';
import { FoodEntry, type Added } from './entry';
import { FamilyRecipes, GroceryList, type Basket } from './family';
import { Journal, UsualMeals } from './journal';
import { useAccount, useJournal, useToday } from './journal-store';
import { MealLog } from './log';
import { FoodChips, FoodPicker, LazyDetails, Select, hint, panel, summary } from './parts';
import { Prices, pricesFrom, type PriceDrafts } from './prices';

const modes = { budget: 'Eat within a budget', build: 'Build my plate', enter: 'Type or scan', fridge: 'Fridge to Fit', family: 'Family recipes', repeat: 'Repeat my usual' };
type Mode = keyof typeof modes;
const dietLabels: Record<Diet, string> = { vegetarian: 'Vegetarian', vegan: 'Vegan', egg: 'Vegetarian + egg', any: 'Everything' };
const contextLabels: Record<Context, string> = { home: 'At home', hostel: 'Hostel', restaurant: 'Restaurant', festival: 'Festival fast (vrat)' };
const contextHints: Record<Context, string> = {
  home: '',
  hostel: 'Shows ready foods and foods you can make in a microwave.',
  restaurant: 'Our sample prices are for home food, and restaurants cost more. Enter menu prices under Prices and food facts. Ask about ghee, cream, nuts and other ingredients.',
  festival: 'Shows common fasting foods, with no grains, pulses or onion. Families differ, so check yours.',
};
const sortLabels: Record<Sort, string> = {
  balanced: 'Best overall',
  before: 'Before training: more carbs, less fat',
  after: 'After training: more protein',
  value: 'Most protein per rupee',
};
const allEquipment = Object.keys(equipmentLabels) as Equipment[];
const flip = <T,>(list: readonly T[], key: T) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

/** Grams stay as typed text, so a half-typed number is never replaced or guessed. The food is looked up, so a new price reaches the plate. */
type Row = { id: string; text: string };
const toRow = ({ food, grams }: Item): Row => ({ id: food.id, text: String(grams) });

function valueText(items: Item[]) {
  const value = proteinPerRupee(items);
  return value === null ? '' : `${value.toFixed(2)} g protein per ₹1`;
}

function Notes({ items, filters }: { items: Item[]; filters: Filters }) {
  return notesFor(items, filters).map((n) => (
    <p key={n} className={hint}>
      {n}
    </p>
  ));
}

/** Planning and the detailed journal, closed at first. Links to /nutrition#plate open it. */
function MoreTools({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const details = box.current;
    const target = plate.current;
    if (!details || !target) return;
    let frame = 0;
    // WebKit can look for #plate again just after load. Two frames let one full layout pass before the id returns.
    const restoreAfterLayout = () => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(restore);
      });
    };
    // Puts the id back, cancels any restore still waiting, and says whether the id was missing.
    function restore() {
      window.removeEventListener('load', restoreAfterLayout);
      cancelAnimationFrame(frame);
      if (!target || target.id === 'plate') return false;
      target.id = 'plate';
      return true;
    }
    const reveal = (idWasMissing: boolean) => {
      // Many browsers open it and scroll by themselves. Scrolling again later would move the page under a person's tap.
      // If the id was missing, the browser had nothing to scroll to, so do it here even when the box is already open.
      if (window.location.hash !== '#plate' || (details.open && !idWasMissing)) return;
      details.open = true;
      target.scrollIntoView();
    };
    // A person chose to move, to #plate or away from it, so the id returns now. A stalled load may never bring it back.
    const onHashChange = () => reveal(restore());
    // Right after DOMContentLoaded the browser goes to #plate and clears focus, which can close a phone keyboard.
    // If a person is already using a control, hide the target until loading settles. Otherwise the browser acts as usual.
    // There is no time limit: an early return of the id could take focus while the person is still typing.
    const keepFocus = () => {
      const active = document.activeElement;
      if (window.location.hash !== '#plate' || !active || active === document.body) return;
      target.removeAttribute('id');
      window.addEventListener('load', restoreAfterLayout, { once: true });
    };

    reveal(false);
    window.addEventListener('hashchange', onHashChange);
    if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', keepFocus, { once: true });
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('DOMContentLoaded', keepFocus);
      restore();
    };
  }, []);
  return (
    <details ref={box}>
      <summary className="flex min-h-14 cursor-pointer flex-col justify-center rounded-card border border-line-strong bg-paper px-4 py-3 md:px-5">
        <span className="text-[17px] font-semibold underline underline-offset-4">More tools</span>
        <span className="text-[14px] text-muted">Plan a meal, set allergies, scan a pack, use the calculators</span>
      </summary>
      <div id="plate" ref={plate} className="flex max-w-[860px] scroll-mt-16 flex-col gap-5 pt-6">
        {children}
      </div>
    </details>
  );
}

/** Starts again when the account in this browser changes, so one person never sees what another typed. */
export function Plate() {
  const account = useAccount();
  return <PlateTools key={account} account={account} />;
}

// Runs on the device only: nothing is sent. Only the journal is stored, and only after the person turns saving on.
// Changing a choice or a price never clears the plate.
function PlateTools({ account }: { account: string }) {
  const hydrated = useHydrated();
  const today = useToday();
  const store = useJournal(account);
  const hasHistory = store.journal.meals.length > 0;
  const [picked, setMode] = useState<Mode>('budget');
  const mode = picked === 'repeat' && !hasHistory ? 'budget' : picked;
  // Journal messages show next to where the person is working, and not in two places.
  // Set with onClick, never onClickCapture: a render in the capture phase resets a checkbox before its onChange, and the click is lost.
  const [inTools, setInTools] = useState(false);
  const [entryUsed, setEntryUsed] = useState(false);
  const [diet, setDiet] = useState<Diet>('vegetarian');
  const [budgetText, setBudgetText] = useState('60');
  const [canCook, setCanCook] = useState(true);
  const [exclude, setExclude] = useState<string[]>([]);
  const [context, setContext] = useState<Context>('home');
  const [sort, setSort] = useState<Sort>('balanced');
  const [minutes, setMinutes] = useState('');
  const [equipment, setEquipment] = useState<Equipment[]>(allEquipment);
  const [have, setHave] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<PriceDrafts>({});
  const [basket, setBasket] = useState<Basket>({});
  const [peopleInput, setPeopleInput] = useState('4');
  const [rows, setRows] = useState<Row[]>([]);
  const [previous, setPrevious] = useState<Row[]>([]);
  const [swapping, setSwapping] = useState('');
  // Counts changes that remove the pressed button, so focus moves to the plate and is not lost.
  const [moved, setMoved] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moved) heading.current?.focus();
  }, [moved]);

  // Kept between renders, so typing grams or logging water does not compare every plate again.
  const catalogue = useMemo(() => withPrices(pricesFrom(drafts)), [drafts]);
  const budget = parseDecimal(budgetText) ?? Number.NaN;
  const budgetOk = validBudget(budget);
  const filters = useMemo<Filters>(
    () => ({
      diet,
      exclude,
      canCook,
      budget,
      context,
      sort,
      minutes: minutes && canCook && context !== 'restaurant' ? Number(minutes) : undefined,
      equipment: equipment.length === allEquipment.length ? undefined : equipment,
    }),
    [diet, exclude, canCook, budget, context, sort, minutes, equipment],
  );
  const eatingOut = context === 'restaurant';
  const active = [context !== 'home', sort !== 'balanced', filters.minutes !== undefined, !eatingOut && canCook && filters.equipment].filter(Boolean).length;
  const fridge = mode === 'fridge';
  const showOptions = mode === 'budget' || (fridge && have.length > 0);
  const options = useMemo(() => (showOptions ? suggestPlates(fridge ? { ...filters, have } : filters, catalogue) : null), [showOptions, fridge, filters, have, catalogue]);

  const items = rows.map(({ id, text }) => ({ food: catalogue.find((f) => f.id === id)!, grams: parseDecimal(text) ?? Number.NaN }));
  const complete = items.every((i) => validGrams(i.grams));
  const totals = plateTotals(items);
  const over = complete && budgetOk ? totals.paise - toPaise(budget) : 0;
  const clashes = items.filter((i) => !fits(i.food, filters));
  const cooking = plateMinutes(items, filters);
  const late = filters.minutes !== undefined && cooking > filters.minutes;
  const unknown = items.filter((i) => i.food.protein === null);
  const own = items.filter((i) => i.food.ownPrice).length;
  const fix = rows.length && complete && over <= 0 && !late ? thaliFix(items, filters, catalogue) : null;

  const usable = catalogue.filter((f) => fits(f, filters) && !rows.some((r) => r.id === f.id));
  const toggle = (key: string) => setExclude((list) => flip(list, key));

  /** Replaces the plate and keeps the last one, so a choice, swap or removal can be undone. */
  const open = (next: Row[]) => {
    setPrevious(rows);
    setRows(next);
    setSwapping('');
    setMoved((n) => n + 1);
  };

  /** Foods the person confirmed. More of a food already on the plate adds to its grams. */
  const addEntries = (added: Added[]) => {
    const next = rows.map((r) => ({ ...r }));
    for (const { id, grams } of added) {
      const same = next.find((r) => r.id === id);
      if (!same) {
        next.push({ id, text: String(grams) });
        continue;
      }
      const now = parseDecimal(same.text);
      same.text = String(Math.round(((validGrams(now) ? now : 0) + grams) * 10) / 10);
    }
    const priced = added.filter((a) => a.rupees !== undefined);
    if (priced.length) setDrafts({ ...drafts, ...Object.fromEntries(priced.map((a) => [a.id, { rupees: String(a.rupees), grams: String(a.grams), asBought: false }])) });
    open(next);
  };

  return (
    // Every control below is off until the page is ready in the browser, so early typing is never lost. Links and <summary> still work.
    <fieldset disabled={!hydrated} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
      {/* Logging uses only the foods to leave out. Budget, time and diet are for planning, and never stop a log. */}
      <div onClick={() => setInTools(false)}>
        <MealLog store={store} today={today} exclude={exclude} quiet={inTools} />
      </div>

      <div onClick={() => setInTools(true)}>
      <MoreTools>
      <div className="flex flex-wrap gap-x-6">
        <Link href="/nutrition/protein" className={summary}>
          Protein calculator
        </Link>
        <Link href="/nutrition/water" className={summary}>
          Water calculator
        </Link>
        <a href="#guides" className={summary}>
          Guides
        </a>
      </div>
      <div className="flex flex-col gap-2">
        <p lang="hi-Latn" className={eyebrow}>
          Aaj kya khaun?
        </p>
        <h2 className={h2}>Choose a meal</h2>
      </div>
      <div role="group" aria-label="How to start" className="flex flex-wrap gap-2">
        {(Object.keys(modes) as Mode[]).filter((value) => value !== 'repeat' || hasHistory).map((value) => (
          // Off until the page is ready in the browser (`today` is empty before that), so a press is never lost.
          <Button
            key={value}
            size="small"
            variant={mode === value ? 'ink' : 'light'}
            aria-pressed={mode === value}
            disabled={!today}
            onClick={() => {
              setMode(value);
              if (value === 'enter') setEntryUsed(true);
            }}
          >
            {modes[value]}
          </Button>
        ))}
      </div>

      <div className={`${panel} flex flex-col gap-3`}>
        <div className="grid grid-cols-2 items-start gap-3">
          <Select label="I eat" value={diet} onChange={(e) => setDiet(e.target.value as Diet)}>
            {Object.entries(dietLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            label="This meal (₹)"
            inputMode="decimal"
            autoComplete="off"
            value={budgetText}
            onChange={(e) => setBudgetText(e.target.value)}
            error={budgetOk ? undefined : 'Enter an amount between ₹1 and ₹2000.'}
          />
        </div>
        {eatingOut ? null : <Checkbox label="I can cook" checked={canCook} onChange={(e) => setCanCook(e.target.checked)} />}
        {contextHints[context] ? <p className={hint}>{contextHints[context]}</p> : null}
        <LazyDetails title={`Place, time and order${active ? ` (${active})` : ''}`}>
          {(opened) => opened ? (
          <>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <Select label="Where or when" value={context} onChange={(e) => setContext(e.target.value as Context)}>
              {Object.entries(contextLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select label="Show first" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            {eatingOut || !canCook ? null : (
              <Select label="Cooking time" value={minutes} onChange={(e) => setMinutes(e.target.value)}>
                <option value="">Any time</option>
                {[10, 20, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    Up to {m} minutes
                  </option>
                ))}
              </Select>
            )}
          </div>
          {eatingOut || !canCook ? null : (
            <>
              <fieldset className="m-0 mt-3 grid grid-cols-2 gap-x-3 border-0 p-0 sm:grid-cols-4">
                <legend className="text-[15px] font-medium">I can cook with</legend>
                {allEquipment.map((e) => (
                  <Checkbox key={e} label={equipmentLabels[e]} checked={equipment.includes(e)} onChange={() => setEquipment((list) => flip(list, e))} />
                ))}
              </fieldset>
              <p className={hint}>Times are estimates for cooking one food after another. A time limit leaves out foods that need soaking.</p>
            </>
          )}
          </>
          ) : (
            <p className={hint}>Choose where you eat, your cooking time and which meals come first. These choices need JavaScript.</p>
          )}
        </LazyDetails>
        <LazyDetails title={`Leave out foods${exclude.length ? ` (${exclude.length})` : ''}`}>
          {(opened) => (
            <>
              <fieldset className="m-0 grid grid-cols-2 gap-x-3 border-0 p-0 sm:grid-cols-4">
                <legend className="sr-only">Leave out foods with</legend>
                {allergens.map((a) => (
                  <Checkbox key={a} label={a} checked={exclude.includes(a)} onChange={() => toggle(a)} />
                ))}
              </fieldset>
              <div className="mt-2 flex flex-col gap-2">
                <FoodPicker label="Leave out one food" action="Leave out" grey list={opened ? foods.filter((f) => !exclude.includes(f.id)) : []} onPick={(f) => toggle(f.id)} />
                <FoodChips list={foods.filter((f) => exclude.includes(f.id))} actionLabel={(name) => `Allow ${name} again`} onRemove={toggle} />
              </div>
              <p className={`${hint} mt-2`}>
                We only know the main allergens. Leaving out milk, egg or soy also leaves out shop roti and bread, because their ingredients vary. With an allergy, always check the label.
              </p>
            </>
          )}
        </LazyDetails>
      </div>

      {fridge ? (
        <section aria-labelledby="fridge" className={`${panel} flex flex-col gap-3`}>
          <h3 id="fridge" className="m-0 text-[20px] font-semibold">
            Foods I have
          </h3>
          <FoodPicker label="A food at home" action="I have this" list={foods.filter((f) => !have.includes(f.id))} onPick={(f) => setHave((list) => [...list, f.id])} />
          <FoodChips list={foods.filter((f) => have.includes(f.id))} actionLabel={(name) => `I do not have ${name}`} onRemove={(id) => setHave((list) => list.filter((k) => k !== id))} />
          <p className={hint}>{have.length ? 'Your amount for this meal covers the whole plate, with the foods you already have.' : 'Pick what is in your kitchen to see meals that use it.'}</p>
        </section>
      ) : null}

      {/* Made on first use, then stays, so typed text and barcode matches are kept when the person looks at another tab.
          Its code comes with the page and is not loaded later, so it also opens offline. */}
      {entryUsed ? (
        <div hidden={mode !== 'enter'}>
          <FoodEntry active={mode === 'enter'} filters={filters} onAdd={addEntries} />
        </div>
      ) : null}

      {options ? (
        <section aria-labelledby="plate-options" className="flex flex-col gap-3">
          <h3 id="plate-options" className="m-0 text-[20px] font-semibold">
            {fridge ? 'Meals with what you have' : 'Meals that fit'}
          </h3>
          <div aria-live="polite">
            {options.ok ? (
              <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
                {options.plates.map((plate) => {
                  const t = plateTotals(plate);
                  const title = plate.map((i) => i.food.name).join(', ');
                  const time = plateMinutes(plate, filters);
                  const buy = plate.filter((i) => !have.includes(i.food.id));
                  return (
                    <li key={title} className={`${panel} flex flex-col gap-3`}>
                      <ul className="m-0 flex list-none flex-col gap-1 p-0">
                        {plate.map((i) => (
                          <li key={i.food.id} className="text-[16px]">
                            <span className="font-medium">{i.food.name}</span>
                            <span className="block text-[14px] text-muted">
                              {measureText(i)}, {i.grams} g
                            </span>
                          </li>
                        ))}
                      </ul>
                      {fridge ? <p className="m-0 text-[15px]">{buy.length ? `To buy: ${buy.map((i) => i.food.name).join(', ')}, about ${formatRupees(plateTotals(buy).paise)}` : 'You have everything.'}</p> : null}
                      <Notes items={plate} filters={filters} />
                      <div className="mt-auto">
                        <p className="m-0 text-[15px] font-semibold">
                          About {formatRupees(t.paise)} · {Math.round(t.protein)} g protein
                        </p>
                        <p className={hint}>{[valueText(plate), time ? `up to ${time} min cooking` : ''].filter(Boolean).join(' · ')}</p>
                      </div>
                      <Button size="small" variant="volt" aria-label={`Choose ${title}`} onClick={() => open(plate.map(toRow))}>
                        Choose
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : budgetOk ? (
              <p className={`${panel} m-0 text-[16px]`}>{options.error}</p>
            ) : null}
          </div>
        </section>
      ) : null}

      {mode === 'family' ? <FamilyRecipes filters={filters} catalogue={catalogue} basket={basket} onBasket={setBasket} peopleInput={peopleInput} onPeople={setPeopleInput} /> : null}

      {mode === 'repeat' ? <UsualMeals store={store} filters={filters} catalogue={catalogue} onRepeat={(again) => open(again.map(toRow))} /> : null}

      {mode === 'build' || rows.length || previous.length ? (
        <section aria-labelledby="my-plate" className={`${panel} flex flex-col gap-4`}>
          <h3 id="my-plate" ref={heading} tabIndex={-1} className="m-0 scroll-mt-24 text-[20px] font-semibold outline-none">
            My plate
          </h3>
          {rows.length ? (
            <ul className="m-0 flex list-none flex-col p-0">
              {items.map((item, index) => {
                const { food } = item;
                const ok = validGrams(item.grams);
                const swaps = swapping === food.id ? swapsFor(items, index, filters, catalogue) : [];
                return (
                  <li key={food.id} className="border-b border-line py-3 first:pt-0">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="m-0 text-[16px] font-medium">{food.name}</p>
                        <p className="m-0 text-[14px] text-muted">{ok ? `About ${measureText(item)} · ${formatRupees(costPaise(item))}${food.ownPrice ? ' (your price)' : ''}` : 'Enter 1 to 1000 g'}</p>
                        <div className="flex gap-4">
                          <button type="button" className="min-h-11 cursor-pointer text-[14px] underline underline-offset-4" aria-label={`Remove ${food.name}`} onClick={() => open(rows.filter((_, i) => i !== index))}>
                            Remove
                          </button>
                          {swapBasis[food.part] ? (
                            <button
                              type="button"
                              className="min-h-11 cursor-pointer text-[14px] underline underline-offset-4"
                              aria-label={`Swap ${food.name}`}
                              aria-expanded={swapping === food.id}
                              onClick={() => setSwapping(swapping === food.id ? '' : food.id)}
                            >
                              Swap
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <label className="flex flex-none items-center gap-2 text-[15px]">
                        <input
                          aria-label={`${food.name}, grams`}
                          aria-invalid={!ok || undefined}
                          inputMode="decimal"
                          autoComplete="off"
                          value={rows[index].text}
                          onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, text: e.target.value } : r)))}
                          className={`min-h-12 w-20 rounded-xl bg-paper px-3 text-right text-[16px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${ok ? 'border border-line-strong' : 'border-2 border-danger'}`}
                        />
                        <span aria-hidden="true">g</span>
                      </label>
                    </div>
                    {swapping === food.id ? (
                      <div className="mt-1 flex flex-col items-start gap-2">
                        <p className={hint}>
                          {!complete ? 'Correct the grams on your plate first.' : swaps.length ? `About ${swapBasis[food.part]}, inside your choices:` : 'No swap fits your choices, amount and time.'}
                        </p>
                        {swaps.map((s) => {
                          const wait = cookMinutes(s.food, filters);
                          return (
                            <Button
                              key={s.food.id}
                              size="small"
                              variant="light"
                              className="text-left"
                              onClick={() => open(rows.map((r, i) => (i === index ? toRow(s) : r)))}
                            >
                              {s.food.name}, {s.grams} g, {formatRupees(costPaise(s))}
                              {wait ? `, ${wait} min` : ''}
                            </Button>
                          );
                        })}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 text-[16px] text-ink-soft">Add the foods you have. We will suggest what is missing.</p>
          )}
          {previous.length ? (
            <Button size="small" variant="light" className="self-start" onClick={() => open(previous)}>
              Undo: bring back the last plate
            </Button>
          ) : null}

          <FoodPicker label="Add a food" action="Add" list={usable} onPick={(f) => setRows([...rows, toRow(portion(f))])} />

          <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
            {rows.length ? (
              <p className="m-0 text-[18px] font-semibold">
                {complete ? `Total: about ${formatRupees(totals.paise)} · ${Math.round(totals.protein)} g protein` : 'Correct the grams to see the total.'}
              </p>
            ) : null}
            {rows.length && complete ? (
              <p className={hint}>
                {[valueText(items), cooking ? `up to ${cooking} min cooking` : '', `prices: ${own} yours, ${items.length - own} ${items.length - own === 1 ? 'sample' : 'samples'}`].filter(Boolean).join(' · ')}
              </p>
            ) : null}
            {unknown.length ? <p className={hint}>Protein is not known for {unknown.map((i) => i.food.name).join(', ')}, so the real total is higher.</p> : null}
            <Notes items={items} filters={filters} />
            {over > 0 ? <p className="m-0 text-[15px] font-medium text-danger">This is {formatRupees(over)} over your amount. Remove a food or use fewer grams.</p> : null}
            {late ? <p className="m-0 text-[15px] font-medium text-danger">This can take {cooking} minutes to cook, more than your limit.</p> : null}
            {clashes.length ? <p className="m-0 text-[15px] font-medium text-danger">Does not match your choices above: {clashes.map((i) => i.food.name).join(', ')}.</p> : null}
            {fix ? (
              <div className="rounded-card bg-mist p-4">
                <p className="m-0 text-[15px]">
                  <span className="font-semibold">Thali Fix:</span> {fix.message}
                  {fix.add ? ` Add ${fix.add.food.name.toLowerCase()} (${measureText(fix.add)}, ${fix.add.grams} g) for about ${formatRupees(costPaise(fix.add))}.` : ''}
                </p>
                {fix.add ? (
                  <Button size="small" variant="volt" className="mt-3" onClick={() => open([...rows, toRow(fix.add!)])}>
                    Add {fix.add.food.name.toLowerCase()}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <Journal store={store} today={today} plate={complete ? items : null} filters={filters} catalogue={catalogue} onRepeat={(again) => open(again.map(toRow))} />
      <GroceryList filters={filters} catalogue={catalogue} basket={basket} onBasket={setBasket} plate={complete ? items : null} have={have} />
      <Prices drafts={drafts} onChange={setDrafts} eatingOut={eatingOut} />

      <p className="m-0 text-[14px] text-muted">
        Prices are samples unless you enter your own, and portions are estimates, so yours will differ. Your plate is not sent. It is saved only if you log it and turn on saving. Food values: USDA FoodData Central.
      </p>
      </MoreTools>
      </div>
    </fieldset>
  );
}
