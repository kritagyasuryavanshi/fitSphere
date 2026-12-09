import { describe, expect, it } from 'vitest';
import { proteinRange, waterPlan } from './nutrition';

describe('proteinRange', () => {
  it('gives 1.4 to 2.0 g per kg a day, rounded to 5 g', () => {
    expect(proteinRange(70)).toMatchObject({ ok: true, lowG: 100, highG: 140 });
  });
  it('gives about 0.4 g per kg a meal over 3 to 4 meals', () => {
    expect(proteinRange(70)).toMatchObject({ perMealG: 30, meals: '3 to 4' });
  });
  it('refuses a weight outside 35 to 200 kg', () => {
    expect(proteinRange(34.9).ok).toBe(false);
    expect(proteinRange(201).ok).toBe(false);
    expect(proteinRange(Number.NaN).ok).toBe(false);
    expect(proteinRange(35).ok).toBe(true);
    expect(proteinRange(200).ok).toBe(true);
  });
});

describe('waterPlan', () => {
  it('gives a daily baseline of about 2.0 L for women and 2.5 L for men', () => {
    expect(waterPlan({ sex: 'female', weightKg: 60 })).toMatchObject({ ok: true, baselineL: 2 });
    expect(waterPlan({ sex: 'male', weightKg: 80 })).toMatchObject({ ok: true, baselineL: 2.5 });
  });
  it('gives 5 to 7 ml per kg about 4 hours before training, rounded to 50 ml', () => {
    expect(waterPlan({ sex: 'male', weightKg: 80 })).toMatchObject({ beforeMl: [400, 550] });
  });
  it('replaces 1.25 to 1.5 L per kg lost, never more than 1 L an hour', () => {
    const p = waterPlan({ sex: 'male', weightKg: 80, beforeKg: 80, afterKg: 79 });
    expect(p).toMatchObject({ ok: true, lossPct: 1.3, afterL: [1.25, 1.5], overHours: 2, warning: null });
  });
  it('warns at a loss of 2% or more', () => {
    const p = waterPlan({ sex: 'female', weightKg: 50, beforeKg: 50, afterKg: 49 });
    expect(p.ok && p.warning).toMatch(/2%/);
  });
  it('refuses a loss of 5% or more and says to get help', () => {
    const p = waterPlan({ sex: 'female', weightKg: 50, beforeKg: 50, afterKg: 47.5 });
    expect(p.ok).toBe(false);
    expect(!p.ok && p.error).toMatch(/medical/);
  });
  it('treats a weight gain as no loss', () => {
    expect(waterPlan({ sex: 'male', weightKg: 80, beforeKg: 80, afterKg: 80.5 })).toMatchObject({ ok: true, afterL: null });
  });
  it('refuses a weight outside 35 to 200 kg', () => {
    expect(waterPlan({ sex: 'male', weightKg: 20 }).ok).toBe(false);
    expect(waterPlan({ sex: 'male', weightKg: 80, beforeKg: 80, afterKg: 300 }).ok).toBe(false);
  });
});
