'use client';

import { Input } from '@fitsphere/ui';
import { useState } from 'react';
import { parseDecimal, proteinRange } from '@/lib/nutrition';
import { useHydrated } from '@/lib/use-hydrated';

// Runs on the device only: nothing is stored or sent.
export function ProteinCalculator() {
  const hydrated = useHydrated();
  const [weight, setWeight] = useState('');
  const kg = parseDecimal(weight);
  const result = kg === undefined ? null : proteinRange(kg);
  return (
    // Off until the page is ready in the browser, so early typing is never lost.
    <fieldset disabled={!hydrated} className="m-0 flex min-w-0 max-w-[560px] flex-col gap-5 border-0 p-0">
      <Input label="Body weight (kg)" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} error={result && !result.ok ? result.error : undefined} />
      <div aria-live="polite">
        {result?.ok ? (
          <dl aria-label="Your protein range" className="m-0 flex flex-col gap-3 border border-line p-5 rounded-card">
            <div>
              <dt className="text-[14px] text-muted">Each day</dt>
              <dd className="m-0 font-display text-[40px] uppercase leading-none">
                {result.lowG} to {result.highG} g
              </dd>
            </div>
            <div>
              <dt className="text-[14px] text-muted">Each meal</dt>
              {result.perMeal.map((m) => (
                <dd key={m.meals} className="m-0 text-[18px] font-semibold">
                  {m.meals} meals: {m.lowG} to {m.highG} g each
                </dd>
              ))}
            </div>
          </dl>
        ) : null}
      </div>
    </fieldset>
  );
}
