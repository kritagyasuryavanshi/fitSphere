'use client';

import { Button, buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { useAccount, useJournal, useToday } from '@/app/(public)/nutrition/journal-store';
import { MAX_WATER_ML, addWater, dayLabel, totalsOf, totalsText } from '@/lib/nutrition-journal';

const CUP_ML = 250;
const link = 'flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4';

/** Starts again when the account in this browser changes, as the plate on /nutrition does. */
export function NutritionToday() {
  const account = useAccount();
  return <Card key={account} account={account} />;
}

// Reads the food journal kept in this browser. Without saving on, a journal lives only while /nutrition is open, so this
// card then offers the way there and no logging that would be lost.
function Card({ account }: { account: string }) {
  const today = useToday();
  const store = useJournal(account);
  const { mode, goal, water, meals } = store.journal;
  const ml = water[today];
  const mine = meals.filter((m) => m.day === today);
  const counts = mode !== 'simple';
  const tooMuch = (ml ?? 0) + CUP_ML > MAX_WATER_ML;

  return (
    <section aria-labelledby="nutrition-today" className="flex flex-col gap-3 rounded-panel border border-line p-6">
      <h2 id="nutrition-today" className="m-0 text-[20px] font-semibold">
        Food and water
      </h2>
      {today && store.saving ? (
        <>
          <p className="m-0 text-[16px]">
            {mine.length ? `${mine.length} ${mine.length === 1 ? 'meal' : 'meals'} logged today` : 'No meal logged today'}
            {counts && mine.length ? `, ${totalsText(totalsOf(mine), 'smart')}` : ''}
            {counts && goal !== null ? `. Your own goal: ${goal} g protein` : ''}.
          </p>
          {counts ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="m-0 text-[16px]">Water: {ml === undefined ? 'nothing logged' : `${ml} ml logged`}</p>
              <Button
                size="small"
                variant="light"
                aria-disabled={tooMuch}
                onClick={() => {
                  if (!tooMuch) store.commit(addWater(today, CUP_ML), `${CUP_ML} ml of water logged for ${dayLabel(today)}.`, addWater(today, -CUP_ML));
                }}
              >
                Log {CUP_ML} ml of water
              </Button>
              {store.canUndo ? (
                <Button size="small" variant="light" onClick={() => store.undo()}>
                  Undo
                </Button>
              ) : null}
            </div>
          ) : null}
          <p role="status" className="m-0 text-[14px] empty:hidden">
            {store.notice}
          </p>
          <p className="m-0 text-[14px] text-muted">From the food journal saved in this browser. FitSphere and your coach do not get it.</p>
        </>
      ) : (
        <p className="m-0 max-w-[60ch] text-[15px] text-ink-soft">Choose a meal for your budget and log it. The food journal stays in this browser, and only if you turn saving on.</p>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <Link href="/nutrition#plate" className={buttonClass({ variant: 'light', size: 'small' })}>
          {today && store.saving ? 'Log a meal' : 'Choose a meal'}
        </Link>
        <Link href="/nutrition/protein" className={link}>
          Work out protein
        </Link>
        <Link href="/nutrition/water" className={link}>
          Work out water
        </Link>
      </div>
    </section>
  );
}
