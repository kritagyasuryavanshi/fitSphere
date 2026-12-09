// Nutrition calculators (docs/plans/new-user-path.md, section 4). They run on the device only: nothing is stored or sent.
// Protein: ISSN position stand (Jäger 2017); Schoenfeld and Aragon 2018. Water: EFSA 2010; ACSM 2007.

type Fail = { ok: false; error: string };
const WEIGHT_ERROR = 'Enter a body weight between 35 and 200 kg.';
const okWeight = (kg: number | undefined) => typeof kg === 'number' && Number.isFinite(kg) && kg >= 35 && kg <= 200;
const round = (x: number, step: number) => Math.round(x / step) * step;

export type Protein = { ok: true; lowG: number; highG: number; perMealG: number; meals: string } | Fail;

/** A daily protein range of 1.4 to 2.0 g per kg, never one target, and about 0.4 g per kg a meal. */
export function proteinRange(weightKg: number): Protein {
  if (!okWeight(weightKg)) return { ok: false, error: WEIGHT_ERROR };
  return { ok: true, lowG: round(1.4 * weightKg, 5), highG: round(2.0 * weightKg, 5), perMealG: round(0.4 * weightKg, 5), meals: '3 to 4' };
}

export type WaterInput = { sex: 'female' | 'male'; weightKg: number; beforeKg?: number; afterKg?: number };
export type Water =
  | { ok: true; baselineL: number; beforeMl: [number, number]; lossPct: number | null; afterL: [number, number] | null; overHours: number | null; warning: string | null }
  | Fail;

/** Daily baseline, the drink before training, and what to replace after it from the weight lost. */
export function waterPlan({ sex, weightKg, beforeKg, afterKg }: WaterInput): Water {
  if (!okWeight(weightKg)) return { ok: false, error: WEIGHT_ERROR };
  const weighed = beforeKg !== undefined && afterKg !== undefined;
  if (weighed && (!okWeight(beforeKg) || !okWeight(afterKg))) return { ok: false, error: WEIGHT_ERROR };
  const base = { ok: true as const, baselineL: sex === 'female' ? 2 : 2.5, beforeMl: [round(5 * weightKg, 50), round(7 * weightKg, 50)] as [number, number] };
  const lossKg = weighed ? Math.max(0, beforeKg! - afterKg!) : 0;
  if (!lossKg) return { ...base, lossPct: null, afterL: null, overHours: null, warning: null };
  const lossPct = Math.round((lossKg / beforeKg!) * 1000) / 10;
  if (lossPct >= 5) {
    return { ok: false, error: 'A loss of 5% or more of your weight in one session is a risk to your health. Stop training, sip water and get medical help if you feel dizzy, confused or unwell.' };
  }
  const afterL: [number, number] = [Math.round(1.25 * lossKg * 100) / 100, Math.round(1.5 * lossKg * 100) / 100];
  return {
    ...base,
    lossPct,
    afterL,
    // No more than 1 L an hour.
    overHours: Math.max(1, Math.ceil(afterL[1])),
    warning: lossPct >= 2 ? `You lost ${lossPct}% of your weight. A loss of 2% or more hurts performance: drink more during your next sessions.` : null,
  };
}
