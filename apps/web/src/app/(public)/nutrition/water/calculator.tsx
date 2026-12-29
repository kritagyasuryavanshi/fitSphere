'use client';

import { Input, RadioCard } from '@fitsphere/ui';
import { useId, useState } from 'react';
import { parseDecimal, waterPlan, type WaterField } from '@/lib/nutrition';
import { useHydrated } from '@/lib/use-hydrated';

// Runs on the device only: nothing is stored or sent.
export function WaterCalculator() {
  const hydrated = useHydrated();
  const [sex, setSex] = useState<'female' | 'male'>();
  const [weight, setWeight] = useState('');
  const [before, setBefore] = useState('');
  const [after, setAfter] = useState('');
  const errorId = useId();
  const result = sex || [weight, before, after].some((s) => s.trim()) ? waterPlan({ sex, weightKg: parseDecimal(weight), beforeKg: parseDecimal(before), afterKg: parseDecimal(after) }) : null;
  const invalid = (field: WaterField) => (result && !result.ok && result.field === field ? { 'aria-invalid': true, 'aria-describedby': errorId } : {});
  return (
    // Off until the page is ready in the browser, so early typing is never lost.
    <fieldset disabled={!hydrated} className="m-0 flex min-w-0 max-w-[560px] flex-col gap-5 border-0 p-0">
      <Input label="Body weight (kg)" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} {...invalid('weight')} />
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-[15px] font-medium">Optional: show a daily guide for</legend>
        <div className="grid grid-cols-2 gap-3">
          <RadioCard name="sex" label="Women" checked={sex === 'female'} onChange={() => setSex('female')} />
          <RadioCard name="sex" label="Men" checked={sex === 'male'} onChange={() => setSex('male')} />
        </div>
      </fieldset>
      <p className="m-0 text-[15px] text-ink-soft">Optional: weigh yourself before and after a session to see what to replace.</p>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Before training (kg)" inputMode="decimal" value={before} onChange={(e) => setBefore(e.target.value)} {...invalid('before')} />
        <Input label="After training (kg)" inputMode="decimal" value={after} onChange={(e) => setAfter(e.target.value)} {...invalid('after')} />
      </div>
      <div aria-live="polite">
        {result && !result.ok ? (
          <p id={errorId} role="alert" className="m-0 text-[16px] font-medium text-danger">
            {result.error}
          </p>
        ) : null}
        {result?.ok && (result.baselineL || result.beforeMl || result.afterL) ? (
          <dl aria-label="Your water plan" className="m-0 flex flex-col gap-3 border border-line p-5 rounded-card">
            {result.baselineL ? (
              <div>
                <dt className="text-[14px] text-muted">Each day, from food and drink</dt>
                <dd className="m-0 font-display text-[40px] uppercase leading-none">About {result.baselineL} L</dd>
              </div>
            ) : null}
            {result.beforeMl ? (
              <div>
                <dt className="text-[14px] text-muted">About 4 hours before training</dt>
                <dd className="m-0 text-[18px] font-semibold">
                  {result.beforeMl[0]} to {result.beforeMl[1]} ml
                </dd>
              </div>
            ) : null}
            {result.afterL ? (
              <div>
                <dt className="text-[14px] text-muted">After training ({result.lossPct}% of your weight lost)</dt>
                <dd className="m-0 text-[18px] font-semibold">
                  {result.afterL[0]} to {result.afterL[1]} L, spread over at least {result.overHours} {result.overHours === 1 ? 'hour' : 'hours'}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {result?.ok && result.note ? <p className="m-0 mt-3 text-[16px]">{result.note}</p> : null}
        {result?.ok && result.warning ? (
          <p role="alert" className="m-0 mt-3 text-[16px] font-medium text-danger">
            {result.warning}
          </p>
        ) : null}
      </div>
    </fieldset>
  );
}
