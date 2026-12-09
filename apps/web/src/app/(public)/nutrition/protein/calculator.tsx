'use client';

import { Input } from '@fitsphere/ui';
import { useState } from 'react';
import { proteinRange } from '@/lib/nutrition';

// Runs on the device only: nothing is stored or sent.
export function ProteinCalculator() {
  const [weight, setWeight] = useState('');
  const result = weight.trim() ? proteinRange(Number(weight)) : null;
  return (
    <div className="flex max-w-[560px] flex-col gap-5">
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
              <dd className="m-0 text-[18px] font-semibold">
                About {result.perMealG} g, over {result.meals} meals
              </dd>
            </div>
          </dl>
        ) : null}
      </div>
    </div>
  );
}
