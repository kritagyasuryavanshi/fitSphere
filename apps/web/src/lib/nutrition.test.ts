import { describe, expect, it } from 'vitest';
import { parseDecimal, proteinRange, waterPlan, type WaterInput } from './nutrition';

const plan = (input: WaterInput) => {
  const p = waterPlan(input);
  if (!p.ok) throw new Error(p.error);
  return p;
};

describe('parseDecimal', () => {
  it('reads point and comma decimals', () => {
    expect(['70', ' 70.5 ', '70,5', '70.', ',5'].map(parseDecimal)).toEqual([70, 70.5, 70.5, 70, 0.5]);
  });
  it('gives undefined for blank and NaN for anything unclear', () => {
    expect(parseDecimal('')).toBeUndefined();
    expect(parseDecimal('   ')).toBeUndefined();
    for (const s of ['abc', '70kg', '7 0', '-70', '+70', '1e2', '70.5.1', '70,5,1', '1,000', '.', ',', 'Infinity', '0x46']) expect(parseDecimal(s), s).toBeNaN();
  });
});

describe('proteinRange', () => {
  it('gives 1.4 to 2.0 g per kg a day, rounded to 5 g', () => {
    expect(proteinRange(70)).toMatchObject({ ok: true, lowG: 100, highG: 140 });
  });
  it('splits the day into three or four meals', () => {
    expect(proteinRange(70)).toMatchObject({
      perMeal: [
        { meals: 3, lowG: 34, highG: 46 },
        { meals: 4, lowG: 25, highG: 35 },
      ],
    });
  });
  it('keeps every split inside the daily range, at every 0.1 kg', () => {
    for (let tenths = 350; tenths <= 2000; tenths++) {
      const p = proteinRange(tenths / 10);
      if (!p.ok) throw new Error(`${tenths / 10} kg refused`);
      for (const m of p.perMeal) {
        expect(m.lowG, `${tenths / 10} kg`).toBeLessThanOrEqual(m.highG);
        expect(m.lowG * m.meals, `${tenths / 10} kg`).toBeGreaterThanOrEqual(p.lowG);
        expect(m.highG * m.meals, `${tenths / 10} kg`).toBeLessThanOrEqual(p.highG);
      }
    }
  });
  it('refuses a weight outside 35 to 200 kg', () => {
    for (const kg of [34.9, 200.1, 0, -70, Number.NaN, Infinity]) expect(proteinRange(kg).ok).toBe(false);
    for (const kg of [35, 200]) expect(proteinRange(kg).ok).toBe(true);
  });
});

describe('waterPlan', () => {
  it('gives a daily guide only for a chosen group', () => {
    expect(plan({ weightKg: 60 }).baselineL).toBeNull();
    expect(plan({ sex: 'female', weightKg: 60 }).baselineL).toBe(2);
    expect(plan({ sex: 'male', weightKg: 80 }).baselineL).toBe(2.5);
  });
  it('gives 5 to 7 ml per kg about 4 hours before training, rounded to 50 ml', () => {
    expect(plan({ weightKg: 80 }).beforeMl).toEqual([400, 550]);
  });
  it('accepts every supported weight at 0.1 kg steps', () => {
    for (let tenths = 350; tenths <= 2000; tenths++) {
      const [low, high] = plan({ weightKg: tenths / 10 }).beforeMl!;
      expect(low, `${tenths / 10} kg`).toBeLessThan(high);
    }
  });
  it('replaces 1.25 to 1.5 L per kg lost, never more than 1 L an hour', () => {
    expect(plan({ weightKg: 80, beforeKg: 80, afterKg: 79 })).toMatchObject({ lossPct: 1.2, afterL: [1.25, 1.5], overHours: 2, note: null, warning: null });
  });
  it('works from the two weigh-ins alone', () => {
    expect(plan({ beforeKg: 80, afterKg: 79 })).toMatchObject({ beforeMl: null, afterL: [1.25, 1.5] });
  });

  it('warns from exactly 2%, before rounding', () => {
    // 1.96% used to round up to 2%.
    expect(plan({ beforeKg: 50, afterKg: 49.02 })).toMatchObject({ lossPct: 1.9, warning: null });
    expect(plan({ beforeKg: 50, afterKg: 49 }).warning).toMatch(/lost 2%/);
    expect(plan({ beforeKg: 50, afterKg: 48.98 }).warning).toMatch(/lost 2%/);
  });
  it('refuses from exactly 5%, before rounding, and says to get help', () => {
    expect(plan({ beforeKg: 50, afterKg: 47.52 })).toMatchObject({ lossPct: 4.9 });
    for (const afterKg of [47.5, 47.48]) {
      const p = waterPlan({ beforeKg: 50, afterKg });
      expect(!p.ok && p.error).toMatch(/medical/);
    }
    // A light person can end below 35 kg.
    const light = waterPlan({ beforeKg: 36, afterKg: 34 });
    expect(!light.ok && light.error).toMatch(/medical/);
  });
  it('is exact at 2% and 5% for every whole kilogram', () => {
    for (let kg = 35; kg <= 200; kg++) {
      expect(plan({ beforeKg: kg, afterKg: kg * 0.98 }).warning, `${kg} kg`).not.toBeNull();
      expect(waterPlan({ beforeKg: kg, afterKg: kg * 0.95 }).ok, `${kg} kg`).toBe(false);
    }
  });

  it('explains an incomplete, unchanged or increased weigh-in', () => {
    expect(plan({ weightKg: 80, beforeKg: 80 })).toMatchObject({ afterL: null, note: expect.stringMatching(/weight after training/) });
    expect(plan({ weightKg: 80, afterKg: 80 })).toMatchObject({ afterL: null, note: expect.stringMatching(/weight before training/) });
    expect(plan({ beforeKg: 80, afterKg: 80 })).toMatchObject({ afterL: null, note: expect.stringMatching(/did not change/) });
    expect(plan({ beforeKg: 80, afterKg: 80.5 })).toMatchObject({ afterL: null, note: expect.stringMatching(/weigh more/) });
  });
  it('names the field that is wrong', () => {
    expect(waterPlan({ weightKg: 20 })).toMatchObject({ ok: false, field: 'weight' });
    expect(waterPlan({ weightKg: 80, beforeKg: Number.NaN })).toMatchObject({ ok: false, field: 'before' });
    expect(waterPlan({ weightKg: 80, beforeKg: 80, afterKg: 300 })).toMatchObject({ ok: false, field: 'after' });
  });
});
