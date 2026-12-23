import type { Metadata } from 'next';
import Link from 'next/link';
import { NutritionDisclaimer } from '../disclaimer';
import { ProteinCalculator } from './calculator';

export const metadata: Metadata = { title: 'Protein calculator · FitSphere', description: 'Your daily protein range for training, from your body weight.' };

export default function ProteinPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 pb-20 pt-10 md:px-10 xl:px-20">
      <div className="flex max-w-[760px] flex-col items-start gap-3">
        <Link href="/nutrition" className="text-[14px] text-muted">
          Nutrition
        </Link>
        <h1 className="m-0 font-display text-[56px] font-normal uppercase leading-[0.95] md:text-[72px]">Protein calculator</h1>
        <p className="m-0 text-[18px] leading-[1.5] text-ink-soft">
          People who train do well on 1.4 to 2.0 g of protein per kg of body weight a day, spread over 3 to 4 meals. This is a range, not a target. Nothing you enter leaves your phone.
        </p>
      </div>
      <ProteinCalculator />
      <Link href="/learn/sc/protein-for-training" className="self-start text-[16px] underline underline-offset-4">
        Read the guide: Protein for training
      </Link>
      <NutritionDisclaimer />
      <p className="m-0 text-[14px] text-muted">Sources: ISSN position stand on protein and exercise (Jäger and others, 2017); Schoenfeld and Aragon, 2018.</p>
    </main>
  );
}
