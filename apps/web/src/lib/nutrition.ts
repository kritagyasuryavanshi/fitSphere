// Nutrition calculators (docs/plans/nutrition-four-phases.md, phase 1). They run on the device only: nothing is stored or sent.
// Protein: ISSN position stand (Jäger 2017); Schoenfeld and Aragon 2018. Water: EFSA 2010; ACSM 2007.

type Fail<Field = never> = { ok: false; error: string; field?: Field };
type Range = [low: number, high: number];

const inRange = (x: number, min: number, max: number) => Number.isFinite(x) && x >= min && x <= max;
// toFixed drops floating point noise, so an exact half always rounds up.
const round = (x: number, step: number) => Math.round(Number((x / step).toFixed(6))) * step;

/** Reads a typed number with a point or a comma decimal. Blank gives undefined, anything unclear gives NaN. */
export function parseDecimal(text: string): number | undefined {
  const s = text.trim();
  if (!s) return undefined;
  // "1,000" could mean one or one thousand, so ask again instead of guessing.
  if (/,\d{3}$/.test(s)) return Number.NaN;
  return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(s) ? Number(s.replace(',', '.')) : Number.NaN;
}

export type Protein = { ok: true; lowG: number; highG: number; perMeal: { meals: number; lowG: number; highG: number }[] } | Fail;

/** A daily protein range of 1.4 to 2.0 g per kg, split into equal whole-gram meals that add up inside that range. */
export function proteinRange(weightKg: number): Protein {
  if (!inRange(weightKg, 35, 200)) return { ok: false, error: 'Enter a body weight between 35 and 200 kg.' };
  const lowG = round(1.4 * weightKg, 5);
  const highG = round(2 * weightKg, 5);
  return { ok: true, lowG, highG, perMeal: [3, 4].map((meals) => ({ meals, lowG: Math.ceil(lowG / meals), highG: Math.floor(highG / meals) })) };
}

export type WaterField = 'weight' | 'before' | 'after';
export type WaterInput = { sex?: 'female' | 'male'; weightKg?: number; beforeKg?: number; afterKg?: number };
export type Water =
  | {
      ok: true;
      /** Only when the person picks a group: we do not assume one. */
      baselineL: number | null;
      beforeMl: Range | null;
      lossPct: number | null;
      afterL: Range | null;
      overHours: number | null;
      /** Why there is no amount to drink after training. */
      note: string | null;
      warning: string | null;
    }
  | Fail<WaterField>;

/** Daily guide, the drink before training, and what to replace after it from the weight lost. */
export function waterPlan({ sex, weightKg, beforeKg, afterKg }: WaterInput): Water {
  if (weightKg !== undefined && !inRange(weightKg, 35, 200)) return { ok: false, field: 'weight', error: 'Enter a body weight between 35 and 200 kg.' };
  if (beforeKg !== undefined && !inRange(beforeKg, 35, 200)) return { ok: false, field: 'before', error: 'Before training: enter a weight between 35 and 200 kg.' };
  // Goes lower than 35, so a light person with a large loss still gets the safety message.
  if (afterKg !== undefined && !inRange(afterKg, 30, 200)) return { ok: false, field: 'after', error: 'After training: enter a weight between 30 and 200 kg.' };

  const plan = {
    ok: true as const,
    baselineL: sex ? (sex === 'female' ? 2 : 2.5) : null,
    beforeMl: weightKg === undefined ? null : ([round(5 * weightKg, 50), round(7 * weightKg, 50)] as Range),
    lossPct: null,
    afterL: null,
    overHours: null,
    note: null,
    warning: null,
  };
  if (beforeKg === undefined && afterKg === undefined) return plan;
  if (beforeKg === undefined || afterKg === undefined) {
    return { ...plan, note: `Add your weight ${beforeKg === undefined ? 'before' : 'after'} training too, to see what to drink after.` };
  }

  // Whole milligrams, so 80 to 78.4 kg is exactly 2% and the limits are compared before any rounding.
  const beforeMg = Math.round(beforeKg * 1e6);
  const lossMg = beforeMg - Math.round(afterKg * 1e6);
  if (lossMg === 0) return { ...plan, note: 'Your weight did not change, so there is no loss to replace. Drink when you are thirsty.' };
  if (lossMg < 0) return { ...plan, note: 'You weigh more than before, so there is no loss to replace. You may have drunk more than you sweated: do not force more water.' };
  if (lossMg * 100 >= beforeMg * 5) {
    return {
      ok: false,
      error: 'Check both weights. A loss of 5% or more of your weight in one session is a risk to your health. Stop training, sip water and get medical help if you feel dizzy, confused or unwell.',
    };
  }
  const lossKg = lossMg / 1e6;
  // Rounded down, so 1.96% never reads as 2% with no warning.
  const lossPct = Math.floor((lossMg * 1000) / beforeMg) / 10;
  return {
    ...plan,
    lossPct,
    afterL: [round(125 * lossKg, 1) / 100, round(150 * lossKg, 1) / 100],
    // No more than 1 L an hour.
    overHours: Math.max(1, Math.ceil(Number((1.5 * lossKg).toFixed(6)))),
    warning: lossMg * 100 >= beforeMg * 2 ? `You lost ${lossPct}% of your weight. A loss of 2% or more hurts performance: drink more during your next sessions.` : null,
  };
}
