import type { Metadata } from 'next';
import Link from 'next/link';
import { NutritionDisclaimer } from '../disclaimer';
import { WaterCalculator } from './calculator';

export const metadata: Metadata = { title: 'Water calculator · FitSphere', description: 'How much to drink each day, before training and after it.' };

export default function WaterPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <div className="flex max-w-[760px] flex-col items-start gap-3">
        <Link href="/nutrition" className="text-[14px] text-muted">
          Nutrition
        </Link>
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">Water calculator</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">
          Losing 2% of your weight in sweat lowers how well you train. Plan your day, your drink before training, and what to replace after. Nothing you enter leaves your phone.
        </p>
      </div>
      <WaterCalculator />
      <Link href="/learn/sc/water-and-hydration" className="self-start text-[16px] underline underline-offset-4">
        Read the guide: Water and hydration
      </Link>
      <NutritionDisclaimer />
      <p className="m-0 text-[14px] text-muted">Sources: EFSA scientific opinion on water intake, 2010; ACSM position stand on exercise and fluid replacement, 2007.</p>
    </main>
  );
}
