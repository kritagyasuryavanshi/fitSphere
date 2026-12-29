import { describe, expect, it } from 'vitest';
import { logFoods } from './log-foods';
import {
  MAX_WATER_ML,
  accountFrom,
  addDays,
  addMeal,
  addWater,
  averageOf,
  checkRepeat,
  dayKey,
  emptyJournal,
  knownTotal,
  lastDays,
  mealText,
  mergeInto,
  ownFood,
  ownFoodId,
  parseJournal,
  prune,
  recentMeals,
  removeMeal,
  serializeJournal,
  shareText,
  slotAt,
  totalsOf,
  totalsText,
  usualMeals,
  type Journal,
  type Meal,
} from './nutrition-journal';
import { withPrices, type Filters } from './nutrition-plate';

const today = '2026-12-23';
const meal = (id: string, day = today, items: Meal['items'] = [['rice', 150], ['dal', 120]], slot: Meal['slot'] = 'dinner'): Meal => ({ id, day, slot, items });
const journal = (patch: Partial<Journal> = {}): Journal => ({ ...emptyJournal, ...patch });
const base: Filters = { diet: 'any', exclude: [], canCook: true, budget: 60 };

describe('days', () => {
  it('uses the local calendar day on both sides of midnight', () => {
    expect(dayKey(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
    expect(dayKey(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01');
  });
  it('crosses months, years and leap days', () => {
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  });
  it('picks a meal name from the hour', () => {
    expect([3, 4, 10, 11, 15, 16, 18, 19].map(slotAt)).toEqual(['dinner', 'breakfast', 'breakfast', 'lunch', 'lunch', 'snack', 'snack', 'dinner']);
  });
});

describe('saved text', () => {
  const full = journal({ mode: 'smart', goal: 100, meals: [meal('a')], water: { [today]: 500 } });
  const raw = serializeJournal({ epoch: 'e1', journal: full });

  it('comes back the same', () => {
    expect(parseJournal(raw)).toEqual({ epoch: 'e1', journal: full });
  });
  it('never writes or reads other fields, such as a body weight', () => {
    expect(serializeJournal({ epoch: 'e1', journal: { ...full, weightKg: 70 } as Journal })).toBe(raw);
    expect(parseJournal(JSON.stringify({ ...JSON.parse(raw), weightKg: 70 }))?.journal).toEqual(full);
  });
  it('refuses damaged text and other versions', () => {
    for (const bad of ['', 'null', '[]', '{', '{}']) expect(parseJournal(bad), bad).toBeNull();
    const patches = [
      { version: 2 },
      { epoch: '' },
      { mode: 'toString' },
      { goal: 5 },
      { goal: '100' },
      { meals: {} },
      { meals: [{ ...meal('a'), day: '2026-02-30' }] },
      { meals: [{ ...meal('a'), slot: 'constructor' }] },
      { meals: [{ ...meal('a'), items: [] }] },
      { meals: [{ ...meal('a'), items: [['rice', 0]] }] },
      { water: { [today]: -1 } },
      { water: { someday: 100 } },
      { water: { [today]: MAX_WATER_ML + 1 } },
    ];
    for (const patch of patches) expect(parseJournal(JSON.stringify({ ...JSON.parse(raw), ...patch })), JSON.stringify(patch)).toBeNull();
  });
  it('keeps 90 days with today', () => {
    const old = journal({ meals: [meal('in', addDays(today, -89)), meal('out', addDays(today, -90))], water: { [addDays(today, -89)]: 1, [addDays(today, -90)]: 1 } });
    const kept = prune(old, today);
    expect(kept.meals.map((m) => m.id)).toEqual(['in']);
    expect(Object.keys(kept.water)).toEqual([addDays(today, -89)]);
  });
});

describe('changes', () => {
  it('can be undone without losing what another tab added', () => {
    const logged = addMeal(meal('a'))(emptyJournal);
    const other = addMeal(meal('b'))(logged);
    expect(removeMeal('a')(other).meals.map((m) => m.id)).toEqual(['b']);
    expect(addMeal(meal('a'))(other)).toBe(other);
  });
  it('makes a day unknown again when its water is undone', () => {
    const once = addWater(today, 250)(emptyJournal);
    expect(once.water).toEqual({ [today]: 250 });
    expect(addWater(today, -250)(once).water).toEqual({});
  });
  it('merges meals once and adds water', () => {
    const merged = mergeInto(journal({ meals: [meal('a'), meal('b')], water: { [today]: 250 } }))(journal({ meals: [meal('a')], water: { [today]: 500 } }));
    expect(merged.meals.map((m) => m.id)).toEqual(['a', 'b']);
    expect(merged.water).toEqual({ [today]: 750 });
  });
});

describe('summaries', () => {
  it('adds up by weight', () => {
    // Rice 150 g and lentils 120 g, from the USDA values per 100 g.
    const t = totalsOf([meal('a')]);
    expect(t.kcal).toBeCloseTo(130 * 1.5 + 116 * 1.2, 6);
    expect(t.protein).toBeCloseTo(2.69 * 1.5 + 9.02 * 1.2, 6);
    expect(t.partial).toBe(false);
    expect(totalsOf([meal('a', today, [['gone', 100], ['rice', 100]])])).toMatchObject({ kcal: 130, partial: true });
  });
  it('shows numbers only in the views that have them', () => {
    const t = totalsOf([meal('a')]);
    expect(totalsText(t, 'simple')).toBe('');
    expect(totalsText(t, 'smart')).toBe('about 15 g protein');
    expect(totalsText(t, 'advanced')).toMatch(/^about 334 kcal, 15 g protein/);
  });
  it('keeps missing days unknown and out of the average', () => {
    const days = lastDays(journal({ meals: [meal('a'), meal('b', addDays(today, -6)), meal('old', addDays(today, -7))], water: { [addDays(today, -1)]: 250 } }), today, 7);
    expect(days.map((d) => d.totals !== null)).toEqual([true, false, false, false, false, false, true]);
    expect(days[5]).toMatchObject({ totals: null, ml: 250 });
    expect(days[6].ml).toBeNull();
    const average = averageOf(days)!;
    expect(average.days).toBe(2);
    expect(average.totals.kcal).toBeCloseTo(totalsOf([meal('a')]).kcal, 6);
    expect(averageOf(lastDays(emptyJournal, today, 7))).toBeNull();
  });
});

describe('foods that are not in our list', () => {
  const paneer = ownFoodId({ name: 'paneer', protein: 20, kcal: null });
  const plain = ownFoodId({ name: ' home | halwa\n', protein: null, kcal: null });

  it('keeps the name and pack values, also after saving', () => {
    expect(ownFood(paneer)).toEqual({ name: 'paneer', protein: 20, kcal: null });
    expect(ownFood(plain)).toEqual({ name: 'home halwa', protein: null, kcal: null });
    const saved = journal({ meals: [meal('a', today, [['rice', 100], [paneer, 50]])] });
    expect(parseJournal(serializeJournal({ epoch: 'e1', journal: saved }))?.journal).toEqual(saved);
  });
  it('refuses foods in our list and damaged ones', () => {
    for (const id of ['rice', 'own', 'own|', 'own||1|2', 'own|a', 'own|a|1', 'own|a|1|2|3', 'own|a|x|', 'own|a|101|', 'own|a||901', 'own|a|-1|']) expect(ownFood(id), id).toBeNull();
  });
  it('shows the name, and counts only what is known', () => {
    const meals = [meal('a', today, [['rice', 100], [paneer, 50], [plain, 80]])];
    expect(mealText(meals[0])).toBe('Cooked rice 100 g, paneer 50 g, home halwa 80 g');
    const protein = knownTotal(meals, 'protein');
    expect(protein.amount).toBeCloseTo(2.69 + 10, 6);
    expect(protein.unknown).toBe(1);
    expect(knownTotal(meals, 'kcal')).toEqual({ amount: 130, unknown: 2 });
    expect(knownTotal([meal('b', today, [[plain, 80]])], 'kcal')).toEqual({ amount: null, unknown: 1 });
    expect(totalsOf(meals).protein).toBeCloseTo(12.69, 6);
    expect(totalsOf(meals).partial).toBe(true);
  });
  it('rounds totals after summing fractional servings', () => {
    const meals = Array.from({ length: 10 }, (_, i) => meal(String(i), today, [['cofid-2021:19-565', 100]]));
    expect(knownTotal(meals, 'protein').amount).toBe(146);
    expect(totalsOf(meals).protein).toBe(146);
  });
  it('counts foods from the log list, also after saving, and keeps them off a planned plate', () => {
    const id = 'cofid-2021:12-495';
    const [small, large] = [100, 150].map((grams) => totalsOf([meal('a', today, [[id, grams]])]));
    expect([small.protein, small.kcal, small.partial]).toEqual([26, 328, false]);
    expect([large.protein, large.kcal]).toEqual([39, 492]);
    const example = meal('b', today, [['roti', 80], ['dal', 120], [id, 100]]);
    expect(Math.round(totalsOf([example]).protein)).toBe(46);
    expect(Math.round(totalsOf([example]).kcal)).toBe(705);
    expect(mealText(example)).toContain('Plain paneer 100 g');
    expect(parseJournal(serializeJournal({ epoch: 'e1', journal: journal({ meals: [example] }) }))?.journal.meals).toEqual([example]);
    expect(checkRepeat(example, base).problems.join(' ')).toContain('cannot use');
  });
  it('counts the Indian paneer estimates at 100, 150 and 200 g', () => {
    // Worked out by hand from three pack labels, the USDA ingredient values and the assumed cooked weights.
    const cases: [string, [protein: number, fat: number, carbs: number, kcal: number]][] = [
      ['paneer', [18.2, 23.6667, 3.8667, 301.3333]],
      ['paneer-bhurji', [10.6489, 18.7926, 5.5204, 231.4074]],
      ['palak-paneer', [7.3822, 10.6927, 4.863, 140.9479]],
      ['dry-paneer-tikka', [17.9943, 27.9206, 4.5702, 340.6984]],
    ];
    for (const [slug, [protein, fat, carbs, kcal]] of cases)
      for (const grams of [100, 150, 200]) {
        const t = totalsOf([meal('a', today, [[`fitsphere-2026-12:${slug}`, grams]])]);
        for (const [got, want] of [[t.protein, protein], [t.fat, fat], [t.carbs, carbs], [t.kcal, kcal]]) expect(got, `${slug} ${grams}`).toBeCloseTo((want * grams) / 100, 3);
        expect(t.partial).toBe(false);
      }
  });
  it('still opens a saved meal with all 47 UK foods, with the same totals', () => {
    const uk = logFoods.filter((f) => f.id.startsWith('cofid-2021:'));
    expect(uk).toHaveLength(47);
    const saved = meal('a', today, uk.map((f) => [f.id, 100]));
    const [read] = parseJournal(serializeJournal({ epoch: 'e1', journal: journal({ meals: [saved] }) }))!.journal.meals;
    // Summed from the CoFID table before the Indian estimates were added.
    expect(totalsOf([read])).toMatchObject({ protein: 309.5, kcal: 8166, partial: false });
    expect(mealText(read)).not.toContain('not in our list');
  });
  it('is not put on a planned plate, where its price and allergens are unknown', () => {
    expect(checkRepeat(meal('a', today, [[paneer, 50]]), base).problems.join(' ')).toContain('cannot use');
  });
});

describe('recent meals', () => {
  it('shows the newest first, and the same foods once with the newest amounts', () => {
    const meals = [meal('old', '2026-12-20', [['banana', 100]]), meal('new', today, [['dal', 200], ['rice', 100]]), meal('same', '2026-12-22'), meal('last', today, [['curd', 100]])];
    expect(recentMeals(meals).map((m) => m.id)).toEqual(['last', 'new', 'old']);
    expect(recentMeals(meals, 1).map((m) => m.id)).toEqual(['last']);
  });
});

describe('repeat', () => {
  it('groups the same foods in any order and keeps the newest amounts', () => {
    const usual = usualMeals([meal('new', today, [['dal', 200], ['rice', 100]]), meal('old', '2026-12-01'), meal('one', today, [['banana', 100]])]);
    expect(usual.map((u) => [u.meal.id, u.times])).toEqual([['new', 2], ['one', 1]]);
  });
  it('blocks a meal that breaks a choice, the amount or the time now', () => {
    const problems = (f: Partial<Filters>, items?: Meal['items'], prices = {}) => checkRepeat(meal('a', today, items), { ...base, ...f }, withPrices(prices)).problems.join(' ');
    expect(problems({})).toBe('');
    expect(problems({ exclude: ['dal'] })).toContain('Boiled lentils');
    expect(problems({ exclude: ['Milk'] }, [['bread', 60]])).toContain('Does not match');
    expect(problems({ diet: 'vegan' }, [['curd', 100]])).toContain('Does not match');
    expect(problems({ context: 'festival' })).toContain('Does not match');
    expect(problems({ canCook: false })).toContain('Does not match');
    // Rice is ₹9 and lentils ₹14.40.
    expect(problems({ budget: 23.4 })).toBe('');
    expect(problems({ budget: 23.3 })).toContain('over your amount');
    expect(problems({}, undefined, { rice: 100 })).toContain('over your amount');
    expect(problems({ budget: Number.NaN })).toContain('Enter an amount');
    expect(problems({ minutes: 30 })).toContain('45 minutes');
    expect(problems({}, [['gone', 100]])).toContain('cannot use');
  });
});

describe('text to share', () => {
  const full = journal({ goal: 100, meals: [meal('a')], water: { [today]: 500 } });
  it('holds only foods and amounts in Simple', () => {
    const text = shareText(full, today, 1);
    expect(text).toContain('Dinner: Cooked rice 150 g, Boiled lentils 120 g');
    expect(text).not.toMatch(/protein|water|kcal/i);
  });
  it('adds what the other views show, and says unknown for missing days', () => {
    expect(shareText({ ...full, mode: 'smart' }, today, 1)).toMatch(/goal: 100 g[^]*about 15 g protein\nWater: 500 ml logged$/);
    expect(shareText({ ...full, mode: 'smart' }, today, 1)).not.toContain('kcal');
    const week = shareText({ ...full, mode: 'advanced' }, today, 7);
    expect(week.match(/Food: unknown, nothing logged/g)).toHaveLength(6);
    expect(week).toContain('334 kcal');
  });
});

describe('account', () => {
  const encode = (x: unknown) => btoa(JSON.stringify(x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const session = (sub: unknown) => `base64-${encode({ access_token: `h.${encode({ sub })}.s`, name: '???>>>' })}`;
  const id = '0b9f3a52-1111-4222-8333-444455556666';

  it('is a guest without a session', () => {
    for (const cookies of ['', 'theme=dark', 'sb-abc-auth-token=', 'sb-abc-auth-token-code-verifier=x']) expect(accountFrom(cookies), cookies).toBe('guest');
  });
  it('reads whole, split and plain sessions', () => {
    const value = session(id);
    expect(accountFrom(`a=b; sb-abc-auth-token=${value}`)).toBe(`user-${id}`);
    expect(accountFrom(`sb-abc-auth-token.1=${value.slice(40)}; sb-abc-auth-token.0=${value.slice(0, 40)}`)).toBe(`user-${id}`);
    expect(accountFrom(`sb-abc-auth-token=${encodeURIComponent(JSON.stringify({ access_token: `h.${encode({ sub: id })}.s` }))}`)).toBe(`user-${id}`);
  });
  it('is unknown, and never a guest, when a session cannot be read', () => {
    for (const cookies of ['sb-abc-auth-token=base64-%%%', 'sb-abc-auth-token.1=abc', `sb-abc-auth-token=${session(5)}`, `sb-a-auth-token=${session(id)}; sb-b-auth-token=${session(id)}`]) expect(accountFrom(cookies), cookies).toBe('unknown');
  });
});
