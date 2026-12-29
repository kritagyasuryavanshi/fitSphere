'use client';

import { Button, Input } from '@fitsphere/ui';
import { useState } from 'react';
import { parseDecimal } from '@/lib/nutrition';
import { foods, formatRupees, measureText, portion, servedPrice, stateLabels, toPaise, type Food } from '@/lib/nutrition-plate';
import { FoodOptions, LazyDetails, Select, hint, panel } from './parts';

/** Typed text for one food, so a half-typed price is never replaced or guessed. */
export type PriceDraft = { rupees: string; grams: string; asBought: boolean };
export type PriceDrafts = Readonly<Record<string, PriceDraft>>;

const draftPrice = (food: Food, d: PriceDraft) => servedPrice(food, parseDecimal(d.rupees), parseDecimal(d.grams), d.asBought);

/** Only complete drafts count. The sample price stays in use for the others. */
export function pricesFrom(drafts: PriceDrafts): Record<string, number> {
  const prices: Record<string, number> = {};
  for (const food of foods) {
    const price = drafts[food.id] && draftPrice(food, drafts[food.id]);
    if (price !== undefined) prices[food.id] = price;
  }
  return prices;
}

export function Prices({ drafts, onChange, eatingOut }: { drafts: PriceDrafts; onChange: (drafts: PriceDrafts) => void; eatingOut: boolean }) {
  const [id, setId] = useState('');
  const food = foods.find((f) => f.id === id);
  const draft: PriceDraft = drafts[id] ?? { rupees: '', grams: '', asBought: !eatingOut };
  const own = food && draftPrice(food, draft);
  const started = draft.rupees.trim() !== '' || draft.grams.trim() !== '';
  const set = (patch: Partial<PriceDraft>) => onChange({ ...drafts, [id]: { ...draft, ...patch } });
  const priced = pricesFrom(drafts);
  const mine = foods.filter((f) => priced[f.id] !== undefined);

  return (
    <LazyDetails className={panel} title={`Prices and food facts${mine.length ? ` (${mine.length} yours)` : ''}`}>
      {(opened) => (
      <div className="mt-2 flex flex-col gap-3">
        <Select label="See or change a food" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Pick a food</option>
          {opened ? <FoodOptions list={foods} /> : null}
        </Select>
        {food ? (
          <>
            <div className="grid grid-cols-2 items-start gap-3">
              <Input label="You pay (₹)" inputMode="decimal" autoComplete="off" value={draft.rupees} onChange={(e) => set({ rupees: e.target.value })} />
              <Input label="For (grams)" inputMode="decimal" autoComplete="off" value={draft.grams} onChange={(e) => set({ grams: e.target.value })} />
            </div>
            {food.yield !== 1 ? (
              <Select label="That weight is" value={draft.asBought ? 'bought' : 'served'} onChange={(e) => set({ asBought: e.target.value === 'bought' })}>
                <option value="bought">As bought, before cooking or peeling</option>
                <option value="served">As served on the plate</option>
              </Select>
            ) : null}
            <p aria-live="polite" className="m-0 text-[15px]">
              {own !== undefined
                ? `Your price: about ${formatRupees(toPaise(own))} for 100 g on the plate.`
                : `Sample price: ${formatRupees(toPaise(food.price))} for 100 g on the plate.${started ? ' To use your own, enter ₹1 to ₹5000 and 1 to 10000 g.' : ''}`}
            </p>
            {/* Always here, so focus is not lost after pressing it. */}
            <Button
              size="small"
              variant="light"
              className="self-start"
              aria-disabled={!started}
              onClick={() => onChange(Object.fromEntries(Object.entries(drafts).filter(([key]) => key !== id)))}
            >
              Use the sample price
            </Button>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px] [&_dd]:m-0 [&_dt]:text-muted">
              <dt>Weight</dt>
              <dd>{stateLabels[food.state]}</dd>
              <dt>One portion</dt>
              <dd>
                {measureText(portion(food))}, about {food.grams} g (our estimate)
              </dd>
              <dt>Ingredients</dt>
              <dd>{food.ingredients}</dd>
              <dt>Main allergens</dt>
              <dd>
                {food.allergen || 'None known'}
                {food.mayContain.length ? `. May contain ${food.mayContain.join(', ').toLowerCase()}` : ''}
              </dd>
              <dt>Source</dt>
              <dd>USDA FoodData Central, SR Legacy, food {food.fdc}. Public domain (CC0)</dd>
            </dl>
          </>
        ) : null}
        <p className={hint}>
          {mine.length ? `Your prices: ${mine.map((f) => f.name).join(', ')}. ` : ''}
          Sample prices are not live and not from a shop. The food values are from the USA, so Indian foods can differ. We have no values here for fibre, salt or vitamins, or for oil added in cooking.
        </p>
      </div>
      )}
    </LazyDetails>
  );
}
