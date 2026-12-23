'use client';

import { Button, Input } from '@fitsphere/ui';
import { useEffect, useRef, useState } from 'react';
import { parseDecimal } from '@/lib/nutrition';
import { formatRupees, groceryList, measureText, notesFor, plateMinutes, plateTotals, recipeFits, recipeItems, recipes, validPeople, type Filters, type Food, type Item } from '@/lib/nutrition-plate';
import { hint, panel, summary } from './parts';

/** People to cook for, by recipe id. */
export type Basket = Readonly<Record<string, number>>;

type Shared = { filters: Filters; catalogue: readonly Food[]; basket: Basket; onBasket: (basket: Basket) => void };

const peopleText = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

export function FamilyRecipes({ filters, catalogue, basket, onBasket, peopleInput, onPeople }: Shared & { peopleInput: string; onPeople: (text: string) => void }) {
  const typed = parseDecimal(peopleInput);
  const people = validPeople(typed) ? typed : 0;
  const ok = people > 0;
  const list = ok ? recipes.filter((r) => recipeFits(r, people, filters, catalogue)) : [];
  return (
    <section aria-labelledby="family-recipes" className="flex flex-col gap-3">
      <h3 id="family-recipes" className="m-0 text-[20px] font-semibold">
        Family recipes
      </h3>
      <div className="max-w-[240px]">
        <Input label="People to cook for" inputMode="numeric" autoComplete="off" value={peopleInput} onChange={(e) => onPeople(e.target.value)} error={ok ? undefined : 'Enter a whole number from 1 to 20.'} />
      </div>
      <p className={hint}>The amount above is for each person. Oil, salt and spices are not counted. Large pots take longer.</p>
      <div aria-live="polite">
        {ok && list.length ? (
          <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
            {list.map((r) => {
              const items = recipeItems(r, people, catalogue);
              const t = plateTotals(items);
              const total = (basket[r.id] ?? 0) + people;
              return (
                <li key={r.id} className={`${panel} flex flex-col gap-2`}>
                  <p className="m-0 text-[16px] font-medium">{r.name}</p>
                  <p className="m-0 text-[15px]">
                    About {formatRupees(t.paise)} for {peopleText(people)} · {Math.round(t.protein / people)} g protein each · {plateMinutes(items, filters)} min cooking
                  </p>
                  <details>
                    <summary className={summary}>Ingredients and steps</summary>
                    <ul className="m-0 list-none p-0 text-[15px]">
                      {items.map((i) => (
                        <li key={i.food.id}>
                          {i.food.name}: {measureText(i)}, {i.grams} g
                        </li>
                      ))}
                    </ul>
                    <p className="m-0 mt-2 text-[15px]">{r.how}</p>
                  </details>
                  {notesFor(items, filters).map((n) => (
                    <p key={n} className={hint}>
                      {n}
                    </p>
                  ))}
                  <Button
                    size="small"
                    variant="volt"
                    className="mt-auto self-start"
                    aria-label={`Put on grocery list: ${r.name}`}
                    aria-disabled={!validPeople(total)}
                    onClick={() => {
                      if (validPeople(total)) onBasket({ ...basket, [r.id]: total });
                    }}
                  >
                    Put on grocery list
                  </Button>
                  {basket[r.id] ? <p className={hint}>On your list for {peopleText(basket[r.id])}.</p> : null}
                </li>
              );
            })}
          </ul>
        ) : ok ? (
          <p className={`${panel} m-0 text-[16px]`}>
            {filters.context === 'restaurant' ? 'Recipes are for cooking at home. Change where you eat to see them.' : 'No recipe fits your choices. Try a higher amount, more time or fewer foods left out.'}
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** `plate` is null when its grams need correcting. */
export function GroceryList({ filters, catalogue, basket, onBasket, plate, have }: Shared & { plate: Item[] | null; have: readonly string[] }) {
  // Counts removals. Each one removes the pressed button, so focus moves to the list title or the empty message.
  const [removed, setRemoved] = useState(0);
  const title = useRef<HTMLElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (removed) (title.current ?? empty.current)?.focus();
  }, [removed]);

  const cooking = recipes.filter((r) => basket[r.id]);
  if (!cooking.length && !plate?.length)
    return removed ? (
      <p ref={empty} tabIndex={-1} className={hint}>
        No recipes on your grocery list.
      </p>
    ) : null;
  const { lines, paise } = groceryList([...cooking.map((r) => recipeItems(r, basket[r.id], catalogue)), plate ?? []]);
  const samples = lines.filter((l) => !l.food.ownPrice).length;
  return (
    <details className={panel}>
      <summary ref={title} className={summary}>
        Grocery list ({lines.length} {lines.length === 1 ? 'food' : 'foods'})
      </summary>
      <section aria-label="Grocery list" className="mt-2 flex flex-col gap-3">
        {cooking.length ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {cooking.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 border-b border-line py-1 text-[15px]">
                <span>
                  {r.name}, for {peopleText(basket[r.id])}
                  {recipeFits(r, basket[r.id], filters, catalogue) ? null : <span className="block font-medium text-danger">Does not match your choices now.</span>}
                </span>
                <button
                  type="button"
                  className="min-h-11 cursor-pointer text-[14px] underline underline-offset-4"
                  aria-label={`Take off: ${r.name}`}
                  onClick={() => {
                    onBasket(Object.fromEntries(Object.entries(basket).filter(([id]) => id !== r.id)));
                    setRemoved((n) => n + 1);
                  }}
                >
                  Take off
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {plate?.length ? <p className={hint}>Includes the foods on your plate, for one person.</p> : null}
        {plate ? null : <p className="m-0 text-[15px] font-medium text-danger">Your plate is not included. Correct its grams first.</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {lines.map((l) => (
            <li key={l.food.id} className="flex justify-between gap-3 text-[15px]">
              <span>
                <span className="font-medium">{l.food.name}</span>: buy about {l.buyGrams} g{l.food.state === 'cooked' ? ' uncooked' : ''}
                <span className="block text-[14px] text-muted">
                  For {Math.round(l.grams * 10) / 10} g on the plate{have.includes(l.food.id) ? '. You have this: check the amount' : ''}
                </span>
              </span>
              <span className="flex-none">{formatRupees(l.paise)}</span>
            </li>
          ))}
        </ul>
        <p className="m-0 text-[16px] font-semibold">Total: about {formatRupees(paise)}</p>
        <p className={hint}>
          {samples ? `${samples} of ${lines.length} prices are samples. ` : 'All prices are yours. '}
          This is the cost of what you use. Full packs cost more. The list disappears when you close or reload this page.
        </p>
      </section>
    </details>
  );
}
