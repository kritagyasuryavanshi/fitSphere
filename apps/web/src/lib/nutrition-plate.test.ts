import { describe, expect, it } from 'vitest';
import {
  allergens,
  contexts,
  cookMinutes,
  costPaise,
  diets,
  fits,
  foods,
  formatRupees,
  groceryList,
  measureText,
  notesFor,
  plateMinutes,
  plateTotals,
  portion,
  proteinPerRupee,
  recipeFits,
  recipeItems,
  recipes,
  servedPrice,
  suggestPlates,
  swapsFor,
  thaliFix,
  validPeople,
  withPrices,
  type Equipment,
  type Filters,
  type Item,
} from './nutrition-plate';

const food = (id: string) => foods.find((f) => f.id === id)!;
const item = (id: string, grams = food(id).grams): Item => ({ food: food(id), grams });
const base: Filters = { diet: 'any', exclude: [], canCook: true, budget: 60 };
const names = (plate: Item[]) => plate.map((i) => i.food.id);

describe('catalogue', () => {
  it('has usable, traceable entries with unique ids', () => {
    expect(foods.length).toBeGreaterThanOrEqual(30);
    expect(new Set(foods.map((f) => f.id)).size).toBe(foods.length);
    for (const f of foods) {
      for (const n of [f.fdc, f.grams, f.price, f.measure[0]]) expect(n, f.id).toBeGreaterThan(0);
      expect(Number.isFinite(f.protein), f.id).toBe(true);
    }
  });
  it('keeps animal foods out of the stricter diets', () => {
    const allowed = (diet: Filters['diet']) => foods.filter((f) => fits(f, { ...base, diet })).map((f) => f.id);
    for (const id of ['milk', 'curd', 'egg', 'chicken', 'fish']) expect(allowed('vegan')).not.toContain(id);
    for (const id of ['egg', 'chicken', 'fish']) expect(allowed('vegetarian')).not.toContain(id);
    for (const id of ['chicken', 'fish']) expect(allowed('egg')).not.toContain(id);
    expect(allowed('any')).toHaveLength(foods.length);
  });
});

describe('plate sums', () => {
  it('matches a plate worked out by hand', () => {
    // Dal 120 g at ₹12, rice 150 g at ₹6, spinach 80 g at ₹12: 14.40 + 9.00 + 9.60.
    const t = plateTotals([item('dal'), item('rice'), item('spinach')]);
    expect(t.paise).toBe(3300);
    expect(t.protein).toBeCloseTo(17.235, 3);
    expect(plateTotals([])).toEqual({ paise: 0, protein: 0 });
  });
  it('writes rupees and household measures', () => {
    expect([formatRupees(3300), formatRupees(1440), formatRupees(5)]).toEqual(['₹33', '₹14.40', '₹0.05']);
    expect(measureText(item('rice'))).toBe('1 small bowl');
    expect(measureText(item('rice', 225))).toBe('1½ small bowls');
    expect(measureText(item('rice', 10))).toBe('less than ¼ small bowl');
    expect(measureText(item('bread'))).toBe('2 slices');
    expect(measureText(item('cucumber'))).toBe('½ cucumber');
  });
});

describe('suggestPlates', () => {
  it('never breaks the diet, an exclusion, the kitchen or the budget', () => {
    const exclusions = [[], ...allergens.map((a) => [a]), ['Milk', 'Wheat'], ['Peanut', 'Tree nuts'], [...allergens], ['rice', 'dal']];
    for (const diet of diets) {
      for (const exclude of exclusions) {
        for (const canCook of [true, false]) {
          for (const budget of [1, 20, 35, 60, 100, 2000]) {
            const f = { diet, exclude, canCook, budget };
            const r = suggestPlates(f);
            if (!r.ok) {
              expect(r.error).not.toBe('');
              continue;
            }
            expect(r.plates.length).toBeGreaterThan(0);
            expect(r.plates.length).toBeLessThanOrEqual(3);
            expect(new Set(r.plates.map((p) => p[0].food.id)).size).toBe(r.plates.length);
            for (const p of r.plates) {
              expect(p.every((i) => fits(i.food, f)), JSON.stringify(f)).toBe(true);
              expect(new Set(names(p)).size).toBe(3);
              expect(plateTotals(p).paise, JSON.stringify(f)).toBeLessThanOrEqual(budget * 100);
            }
          }
        }
      }
    }
  });
  it('gives three different plates for the starting choices', () => {
    const r = suggestPlates({ ...base, diet: 'vegetarian' });
    expect(r.ok && r.plates).toHaveLength(3);
  });
  it('allows a plate at exactly the budget and says what the cheapest one costs', () => {
    const low = suggestPlates({ ...base, budget: 1 });
    const cheapest = Number(!low.ok && low.error.match(/about ₹([\d.]+)\.$/)?.[1]);
    expect(cheapest).toBeGreaterThan(1);
    expect(suggestPlates({ ...base, budget: cheapest }).ok).toBe(true);
    expect(suggestPlates({ ...base, budget: cheapest - 0.01 }).ok).toBe(false);
  });
  it('explains when the food choices leave nothing', () => {
    const r = suggestPlates({ diet: 'vegan', exclude: ['Peanut', 'Tree nuts'], canCook: false, budget: 500 });
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/food choices.*turn on cooking/) });
  });
  it('refuses an unusable budget', () => {
    for (const budget of [0, -5, 2001, Number.NaN]) expect(suggestPlates({ ...base, budget })).toEqual({ ok: false, error: expect.stringMatching(/between ₹1 and ₹2000/) });
  });
});

describe('thaliFix', () => {
  it('adds one missing part, protein first, inside the budget', () => {
    const plate = [item('rice'), item('spinach')];
    const { add } = thaliFix(plate, { ...base, diet: 'vegan' });
    expect(add?.food.part).toBe('protein');
    expect(plateTotals([...plate, add!]).paise).toBeLessThanOrEqual(6000);
  });
  it('respects diet, exclusions and kitchen for every pair of foods', () => {
    const f: Filters = { diet: 'vegetarian', exclude: ['Milk', 'Soy'], canCook: false, budget: 45 };
    for (const a of foods) {
      for (const b of foods) {
        if (a.id === b.id) continue;
        const plate = [portion(a), portion(b)];
        const { add, message } = thaliFix(plate, f);
        expect(message).not.toBe('');
        if (!add) continue;
        expect(fits(add.food, f)).toBe(true);
        expect([a.id, b.id]).not.toContain(add.food.id);
        expect(plateTotals(plate).paise + costPaise(add)).toBeLessThanOrEqual(4500);
      }
    }
  });
  it('adds nothing to a full plate, an over-budget plate or without a budget', () => {
    expect(thaliFix([item('dal'), item('rice'), item('spinach')], base).add).toBeNull();
    expect(thaliFix([item('chicken', 500)], base).add).toBeNull();
    expect(thaliFix([item('dal')], { ...base, budget: Number.NaN }).add).toBeNull();
  });
});

describe('food facts', () => {
  it('gives every food a state, a yield, ingredients and a way to cook it if it needs one', () => {
    for (const f of foods) {
      expect(f.yield, f.id).toBeGreaterThan(0);
      expect(f.ingredients, f.id).not.toBe('');
      expect(Object.keys(f.methods).length > 0, f.id).toBe(f.cook);
      if (f.state !== 'cooked') expect(f.yield, f.id).toBeLessThanOrEqual(1);
    }
  });
  it('treats shop roti and bread as able to contain milk, egg or soy', () => {
    for (const id of ['roti', 'bread']) {
      expect(food(id).ingredients).toMatch(/some contain milk, egg or soy/);
      expect(fits(food(id), { ...base, diet: 'vegan' })).toBe(false);
      expect(fits(food(id), { ...base, diet: 'vegetarian' })).toBe(true);
      for (const a of ['Wheat', 'Milk', 'Egg', 'Soy', id]) expect(fits(food(id), { ...base, exclude: [a] }), a).toBe(false);
      expect(notesFor([item(id)], base).join()).toMatch(/Check the label/);
    }
  });
});

describe('prices', () => {
  it('turns a shop price into a price on the plate', () => {
    // 1 kg of raw dal at ₹150 gives 2.5 kg cooked: ₹6 for 100 g, so 120 g costs ₹7.20.
    const dal = servedPrice(food('dal'), 150, 1000, true)!;
    expect(dal).toBeCloseTo(6, 10);
    expect(servedPrice(food('dal'), 90, 150, false)).toBeCloseTo(60, 10);
    const priced = withPrices({ dal });
    const plate = ['dal', 'rice', 'spinach'].map((id) => portion(priced.find((f) => f.id === id)!));
    expect(plate.map((i) => Boolean(i.food.ownPrice))).toEqual([true, false, false]);
    expect(plateTotals(plate).paise).toBe(720 + 900 + 960);
    expect(food('dal').price).toBe(12);
  });
  it('refuses missing and impossible amounts', () => {
    for (const [r, g] of [[undefined, 100], [10, undefined], [0, 100], [10, 0], [Number.NaN, 100], [10, Number.NaN], [5001, 100], [10, 10001]]) expect(servedPrice(food('rice'), r, g, true)).toBeUndefined();
  });
  it('uses the new price for the budget', () => {
    const f: Filters = { ...base, diet: 'vegetarian' };
    const catalogue = withPrices(Object.fromEntries(foods.map((x) => [x.id, 200])));
    expect(suggestPlates(f).ok).toBe(true);
    expect(suggestPlates(f, catalogue).ok).toBe(false);
  });
  it('works out protein per rupee', () => {
    expect(proteinPerRupee([item('dal')])).toBeCloseTo(10.824 / 14.4, 6);
    expect(proteinPerRupee([])).toBeNull();
  });
  it('counts a missing nutrient as zero and never swaps on it', () => {
    const unknown = { ...food('dal'), protein: null };
    expect(plateTotals([portion(unknown)]).protein).toBe(0);
    expect(swapsFor([portion(unknown)], 0, base)).toEqual([]);
  });
});

describe('time, equipment and context', () => {
  it('uses the fastest allowed way to cook', () => {
    expect(cookMinutes(food('dal'), base)).toBe(25);
    expect(cookMinutes(food('dal'), { ...base, equipment: ['pan'] })).toBe(40);
    expect(cookMinutes(food('dal'), { ...base, equipment: [] })).toBeNull();
    expect(cookMinutes(food('dal'), { ...base, context: 'hostel' })).toBeNull();
    expect(cookMinutes(food('dal'), { ...base, canCook: false, context: 'restaurant' })).toBe(0);
    expect(plateMinutes([item('dal'), item('rice'), item('spinach')], base)).toBe(50);
  });
  it('leaves out foods that need soaking when time is short, but not in a restaurant', () => {
    expect(fits(food('rajma'), { ...base, minutes: 60 })).toBe(false);
    expect(fits(food('rajma'), { ...base, minutes: 60, context: 'restaurant' })).toBe(true);
    expect(notesFor([item('rajma')], base).join()).toMatch(/soak overnight/);
    expect(notesFor([item('rajma')], { ...base, context: 'restaurant' })).toEqual([]);
  });
  it('keeps grains, pulses, eggs, meat and onion out of a fast', () => {
    for (const id of ['rice', 'roti', 'bread', 'dal', 'chana', 'tofu', 'peas', 'egg', 'chicken', 'fish', 'onion']) expect(fits(food(id), { ...base, context: 'festival' }), id).toBe(false);
  });
  it('never breaks a choice, in plates, swaps or Thali Fix, with sample and own prices', () => {
    const catalogues = [foods, withPrices({ rice: 2.142857, milk: 6.8, dal: 33.33, banana: 90 })];
    const kits: (Equipment[] | undefined)[] = [undefined, ['microwave'], []];
    for (const catalogue of catalogues)
      for (const diet of diets)
        for (const exclude of [[], ['Milk'], ['Egg', 'Soy'], ['Wheat', 'Peanut'], ['rice', 'curd'], allergens])
          for (const context of contexts)
            for (const minutes of [undefined, 10, 30])
              for (const equipment of kits)
                for (const budget of [35.5, 60]) {
                  const f: Filters = { diet, exclude, canCook: true, budget, context, minutes, equipment };
                  const check = (plate: Item[]) => {
                    const ok =
                      plate.every((i) => fits(i.food, f) && !exclude.some((x) => [i.food.id, i.food.allergen, ...i.food.mayContain].includes(x))) &&
                      new Set(names(plate)).size === plate.length &&
                      plateTotals(plate).paise <= Math.round(budget * 100) &&
                      plateMinutes(plate, f) <= (minutes ?? Infinity);
                    if (!ok) throw new Error(`${JSON.stringify(f)} ${names(plate)}`);
                  };
                  const r = suggestPlates(f, catalogue);
                  if (!r.ok) {
                    if (!r.error) throw new Error(JSON.stringify(f));
                    continue;
                  }
                  for (const plate of r.plates) {
                    check(plate);
                    plate.forEach((_, index) => {
                      for (const swap of swapsFor(plate, index, f, catalogue)) check(plate.map((i, n) => (n === index ? swap : i)));
                      const rest = plate.filter((_, n) => n !== index);
                      const { add } = thaliFix(rest, f, catalogue);
                      if (add) check([...rest, add]);
                    });
                  }
                }
  }, 30_000);
  it('has a plate for each context with a normal amount', () => {
    for (const context of contexts) expect(suggestPlates({ ...base, diet: 'vegetarian', context }).ok, context).toBe(true);
  });
});

describe('order', () => {
  const sum = (p: Item[], key: 'carbs' | 'protein') => p.reduce((s, i) => s + (i.food[key]! * i.grams) / 100, 0);
  const plates = (sort: Filters['sort']) => {
    const r = suggestPlates({ ...base, budget: 150, sort });
    return r.ok ? r.plates : [];
  };
  it('puts the most protein per rupee first', () => {
    const values = plates('value').map((p) => proteinPerRupee(p)!);
    expect(values).toHaveLength(3);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    for (const p of [...plates('balanced'), ...plates('after')]) expect(values[0]).toBeGreaterThanOrEqual(proteinPerRupee(p)!);
  });
  it('gives more protein after training and more carbohydrate before it', () => {
    expect(sum(plates('after')[0], 'protein')).toBeGreaterThan(sum(plates('before')[0], 'protein'));
    expect(sum(plates('before')[0], 'carbs')).toBeGreaterThan(sum(plates('after')[0], 'carbs'));
  });
});

describe('Fridge to Fit', () => {
  it('uses the foods at home first', () => {
    const r = suggestPlates({ ...base, diet: 'vegan', have: ['dal', 'potato', 'gobi'] });
    expect(r.ok && names(r.plates[0])).toEqual(['dal', 'potato', 'gobi']);
    for (const p of r.ok ? r.plates : []) expect(names(p).some((id) => ['dal', 'potato', 'gobi'].includes(id))).toBe(true);
  });
  it('never uses a food at home that breaks a choice', () => {
    expect(suggestPlates({ ...base, diet: 'vegan', have: ['egg', 'milk'] })).toEqual({ ok: false, error: expect.stringMatching(/None of the foods you have/) });
    const r = suggestPlates({ ...base, diet: 'vegan', have: ['egg', 'dal'] });
    expect(r.ok && r.plates.flatMap(names)).not.toContain('egg');
  });
});

describe('swaps', () => {
  it('adjusts the portion to keep the protein, worked out by hand', () => {
    // Dal 120 g has 10.824 g protein. Chickpeas: 122 g, rajma: 125 g, moong: 154 g, each to the nearest 5 g.
    const plate = [item('dal'), item('rice'), item('spinach')];
    expect(swapsFor(plate, 0, { ...base, diet: 'vegetarian' }).map((s) => [s.food.id, s.grams])).toEqual([['chana', 120], ['rajma', 125], ['moong', 155]]);
  });
  it('gives nothing without a budget, with bad grams, for extras or for a missing row', () => {
    expect(swapsFor([item('dal')], 0, { ...base, budget: Number.NaN })).toEqual([]);
    expect(swapsFor([item('dal'), item('rice', Number.NaN)], 0, base)).toEqual([]);
    expect(swapsFor([item('onion')], 0, base)).toEqual([]);
    expect(swapsFor([item('dal')], 3, base)).toEqual([]);
  });
});

describe('family recipes and groceries', () => {
  const dalChawal = recipes.find((r) => r.id === 'dal-chawal')!;
  const rajma = recipes.find((r) => r.id === 'rajma-chawal')!;
  it('uses known foods and scales by yield', () => {
    for (const r of recipes) for (const [id] of r.items) expect(food(id), `${r.id} ${id}`).toBeDefined();
    expect(recipeItems(dalChawal, 6).map((i) => i.grams)).toEqual([720, 900, 480, 120, 180]);
    expect(plateTotals(recipeItems(dalChawal, 4)).paise).toBe(14640);
  });
  it('checks the amount for each person at the exact limit', () => {
    expect(recipeFits(dalChawal, 4, { ...base, budget: 36.6 })).toBe(true);
    expect(recipeFits(dalChawal, 4, { ...base, budget: 36.59 })).toBe(false);
  });
  it('follows diet, exclusions, time and place', () => {
    const ids = (f: Partial<Filters>) => recipes.filter((r) => recipeFits(r, 4, { ...base, budget: 300, ...f })).map((r) => r.id);
    expect(ids({})).toHaveLength(recipes.length);
    expect(ids({ diet: 'vegan' })).toEqual(['dal-chawal', 'rajma-chawal', 'matar-tofu']);
    expect(ids({ exclude: ['Egg'] })).not.toContain('chole-roti');
    expect(ids({ minutes: 49 })).not.toContain('dal-chawal');
    expect(ids({ minutes: 50 })).toContain('dal-chawal');
    expect(ids({ context: 'restaurant' })).toEqual([]);
  });
  it('accepts 1 to 20 whole people', () => {
    expect([1, 20].every(validPeople)).toBe(true);
    expect([0, 21, 2.5, Number.NaN, undefined].some(validPeople)).toBe(false);
  });
  it('combines meals into one list in weights to buy, worked out by hand', () => {
    const { lines, paise } = groceryList([recipeItems(dalChawal, 4), recipeItems(rajma, 2), [item('rice')]]);
    expect(Object.fromEntries(lines.map((l) => [l.food.id, [l.grams, l.buyGrams, l.paise]]))).toEqual({
      dal: [480, 192, 5760],
      rice: [1050, 375, 6300],
      spinach: [320, 427, 3840],
      onion: [160, 178, 960],
      tomato: [240, 240, 1920],
      rajma: [240, 100, 3600],
    });
    expect(paise).toBe(22380);
    expect(groceryList([])).toEqual({ lines: [], paise: 0 });
  });
});
