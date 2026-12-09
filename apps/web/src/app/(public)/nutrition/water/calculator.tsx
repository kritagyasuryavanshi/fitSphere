'use client';

import { Input, RadioCard } from '@fitsphere/ui';
import { useState } from 'react';
import { waterPlan } from '@/lib/nutrition';

const num = (s: string) => (s.trim() ? Number(s) : undefined);

// Runs on the device only: nothing is stored or sent.
export function WaterCalculator() {
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [weight, setWeight] = useState('');
  const [before, setBefore] = useState('');
  const [after, setAfter] = useState('');
  const weighed = before.trim() && after.trim();
  const result = weight.trim() ? waterPlan({ sex, weightKg: Number(weight), ...(weighed ? { beforeKg: num(before), afterKg: num(after) } : {}) }) : null;
  return (
    <div className="flex max-w-[560px] flex-col gap-5">
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-[15px] font-medium">Daily baseline for</legend>
        <div className="grid grid-cols-2 gap-3">
          <RadioCard name="sex" label="Women" checked={sex === 'female'} onChange={() => setSex('female')} />
          <RadioCard name="sex" label="Men" checked={sex === 'male'} onChange={() => setSex('male')} />
        </div>
      </fieldset>
      <Input label="Body weight (kg)" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
      <p className="m-0 text-[15px] text-ink-soft">Optional: weigh yourself before and after a session to see what to replace.</p>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Before training (kg)" inputMode="decimal" value={before} onChange={(e) => setBefore(e.target.value)} />
        <Input label="After training (kg)" inputMode="decimal" value={after} onChange={(e) => setAfter(e.target.value)} />
      </div>
      <div aria-live="polite">
        {result && !result.ok ? (
          <p role="alert" className="m-0 text-[16px] font-medium text-danger">
            {result.error}
          </p>
        ) : null}
        {result?.ok ? (
          <dl aria-label="Your water plan" className="m-0 flex flex-col gap-3 border border-line p-5 rounded-card">
            <div>
              <dt className="text-[14px] text-muted">Each day, from food and drink</dt>
              <dd className="m-0 font-display text-[40px] uppercase leading-none">About {result.baselineL} L</dd>
            </div>
            <div>
              <dt className="text-[14px] text-muted">About 4 hours before training</dt>
              <dd className="m-0 text-[18px] font-semibold">
                {result.beforeMl[0]} to {result.beforeMl[1]} ml
              </dd>
            </div>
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
        {result?.ok && result.warning ? (
          <p role="alert" className="m-0 mt-3 text-[16px] font-medium text-danger">
            {result.warning}
          </p>
        ) : null}
      </div>
    </div>
  );
}
