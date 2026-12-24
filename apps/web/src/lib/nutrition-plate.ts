// Shared food functions for the plate (docs/plans/nutrition-four-phases.md). Pure and on the device: nothing is stored or sent.
// foods.json: USDA SR Legacy (CC0), nutrients per 100 g, sample prices in rupees per 100 g, and grams in one portion.
// All weights and prices are for food as served. `yield` turns them into the weight to buy.
import data from './foods.json';

/** From strictest to widest: each diet also allows everything before it. */
export const diets = ['vegan', 'vegetarian', 'egg', 'any'] as const;
export type Diet = (typeof diets)[number];
export type Part = 'protein' | 'staple' | 'plant' | 'extra';

export const equipmentLabels = { pan: 'Stove and pan', cooker: 'Pressure cooker', microwave: 'Microwave', oven: 'Oven' };
export type Equipment = keyof typeof equipmentLabels;
export const contexts = ['home', 'hostel', 'restaurant', 'festival'] as const;
export type Context = (typeof contexts)[number];
export type Sort = 'balanced' | 'before' | 'after' | 'value';
export const stateLabels = { cooked: 'Weighed after cooking', raw: 'Weighed raw, without peel or waste', ready: 'Weighed as bought, ready to eat' };

type Nutrient = 'protein' | 'fat' | 'carbs';
export type Food = Omit<(typeof data)[number], Nutrient> &
  /** Null when the source has no value. It counts as 0 and the plate says so. */
  Record<Nutrient, number | null> & {
    part: Part;
    diet: Diet;
    /** Needs a kitchen. */
    cook: boolean;
    /** One portion as a household measure, such as 2 slices. An estimate. */
    measure: [count: number, one: string, many: string];
    state: keyof typeof stateLabels;
    /** Grams served from 1 g bought, after peeling and cooking. An estimate. */
    yield: number;
    /** Each way to cook it, in estimated minutes. Empty when it needs no cooking. */
    methods: Partial<Record<Equipment, number>>;
    /** Needs hours of soaking, which the minutes leave out. */
    soak: boolean;
    ingredients: string;
    /** Allergens in some packs. Leaving out one of these leaves out the food. */
    mayContain: readonly string[];
    /** The person set this price. Otherwise it is a sample. */
    ownPrice?: boolean;
  };
export type Item = { food: Food; grams: number };
/** `exclude` holds allergen names and food ids. `budget` is rupees for this meal, for one person. */
export type Filters = {
  diet: Diet;
  exclude: readonly string[];
  canCook: boolean;
  budget: number;
  /** Cooking time for the whole plate, one food after another. No limit when missing. */
  minutes?: number;
  /** All equipment when missing. */
  equipment?: readonly Equipment[];
  context?: Context;
  sort?: Sort;
  /** Fridge to Fit: food ids at home. Every plate then uses at least one. */
  have?: readonly string[];
};

const bowl: Food['measure'] = [1, 'small bowl', 'small bowls'];
const handful: Food['measure'] = [1, 'small handful', 'small handfuls'];
const palm: Food['measure'] = [1, 'palm-sized piece', 'palm-sized pieces'];
const whole = (one: string, count = 1): Food['measure'] => [count, one, `${one}s`];

// What foods.json does not hold. Every food needs a row here and in `prep` (nutrition-plate.test.ts checks).
const details: Record<string, [Part, 'cook' | 'ready', Food['measure'], Diet?]> = {
  dal: ['protein', 'cook', bowl],
  moong: ['protein', 'cook', bowl],
  rajma: ['protein', 'cook', bowl],
  chana: ['protein', 'cook', bowl],
  tofu: ['protein', 'cook', whole('small block')],
  egg: ['protein', 'cook', whole('egg'), 'egg'],
  chicken: ['protein', 'cook', palm, 'any'],
  fish: ['protein', 'cook', palm, 'any'],
  curd: ['protein', 'ready', bowl, 'vegetarian'],
  milk: ['protein', 'ready', [1, 'glass', 'glasses'], 'vegetarian'],
  peanuts: ['protein', 'ready', handful],
  almonds: ['protein', 'ready', handful],
  rice: ['staple', 'cook', bowl],
  brown: ['staple', 'cook', bowl],
  millet: ['staple', 'cook', bowl],
  quinoa: ['staple', 'cook', bowl],
  corn: ['staple', 'cook', bowl],
  potato: ['staple', 'cook', [1, 'potato', 'potatoes']],
  // Commercial roti and bread can contain milk, so they are not vegan here. Egg would need the
  // non-vegetarian mark in India, so vegetarians still see them, with a note to check the pack.
  roti: ['staple', 'ready', whole('roti'), 'vegetarian'],
  bread: ['staple', 'ready', whole('slice', 2), 'vegetarian'],
  spinach: ['plant', 'cook', bowl],
  gobi: ['plant', 'cook', bowl],
  peas: ['plant', 'cook', bowl],
  broccoli: ['plant', 'cook', bowl],
  cucumber: ['plant', 'ready', whole('cucumber', 0.5)],
  carrot: ['plant', 'ready', whole('carrot')],
  tomato: ['plant', 'ready', [1, 'small tomato', 'small tomatoes']],
  banana: ['plant', 'ready', whole('small banana')],
  apple: ['plant', 'ready', whole('small apple')],
  orange: ['plant', 'ready', whole('orange')],
  mango: ['plant', 'ready', [0.5, 'mango', 'mangoes']],
  watermelon: ['plant', 'ready', bowl],
  onion: ['extra', 'ready', whole('small onion')],
};

/** Preparation state, yield and cooking minutes. FitSphere estimates, not measured. */
const prep: Record<string, [Food['state'], number, Food['methods']?]> = {
  dal: ['cooked', 2.5, { cooker: 25, pan: 40 }],
  moong: ['cooked', 2.5, { cooker: 25, pan: 45 }],
  rajma: ['cooked', 2.4, { cooker: 40, pan: 90 }],
  chana: ['cooked', 2.4, { cooker: 40, pan: 90 }],
  tofu: ['raw', 1, { pan: 10, microwave: 5 }],
  egg: ['cooked', 0.88, { pan: 12 }],
  chicken: ['cooked', 0.72, { pan: 20, oven: 35 }],
  fish: ['cooked', 0.78, { pan: 12, oven: 20 }],
  curd: ['ready', 1],
  milk: ['ready', 1],
  peanuts: ['ready', 1],
  almonds: ['ready', 1],
  rice: ['cooked', 2.8, { cooker: 20, pan: 25, microwave: 20 }],
  brown: ['cooked', 2.6, { cooker: 30, pan: 45 }],
  millet: ['cooked', 2.8, { cooker: 20, pan: 30 }],
  quinoa: ['cooked', 2.8, { cooker: 15, pan: 20, microwave: 20 }],
  corn: ['cooked', 1, { cooker: 12, pan: 12, microwave: 6 }],
  potato: ['cooked', 0.9, { cooker: 15, pan: 25, microwave: 8 }],
  roti: ['ready', 1],
  bread: ['ready', 1],
  spinach: ['cooked', 0.75, { pan: 8, microwave: 5 }],
  gobi: ['cooked', 0.6, { pan: 12, microwave: 8 }],
  peas: ['cooked', 0.95, { pan: 8, microwave: 5 }],
  broccoli: ['cooked', 0.7, { pan: 8, microwave: 5 }],
  cucumber: ['raw', 0.95],
  carrot: ['raw', 0.9],
  tomato: ['raw', 1],
  banana: ['raw', 0.65],
  apple: ['raw', 0.9],
  orange: ['raw', 0.7],
  mango: ['raw', 0.65],
  watermelon: ['raw', 0.6],
  onion: ['raw', 0.9],
};
const soaked = ['rajma', 'chana'];
const bakery = ['roti', 'bread'];
const ingredients: Record<string, string> = {
  roti: 'Wheat flour, water, oil and salt. Varies by pack: some contain milk, egg or soy',
  bread: 'Whole wheat flour, water, yeast, oil, sugar and salt. Varies by pack: some contain milk, egg or soy',
  curd: 'Milk and curd culture',
  tofu: 'Soya beans, water and a setting agent',
};

export const foods: Food[] = data.map((f) => {
  const [part, kitchen, measure, diet = 'vegan'] = details[f.id];
  const [state, yielded, methods = {}] = prep[f.id];
  return {
    ...f,
    part,
    cook: kitchen === 'cook',
    measure,
    diet,
    state,
    yield: yielded,
    methods,
    soak: soaked.includes(f.id),
    ingredients: ingredients[f.id] ?? 'Only this food, with no oil, salt or spices',
    mayContain: bakery.includes(f.id) ? ['Milk', 'Egg', 'Soy'] : [],
  };
});
export const allergens = [...new Set(foods.map((f) => f.allergen).filter(Boolean))].sort();

/** The catalogue with the person's own prices, in rupees per 100 g served. */
export const withPrices = (prices: Readonly<Record<string, number>>): Food[] => foods.map((f) => (prices[f.id] === undefined ? f : { ...f, price: prices[f.id], ownPrice: true }));

/** "₹60 for 500 g" as rupees per 100 g served, or undefined when an amount is missing or out of range. */
export function servedPrice(food: Food, rupees: number | undefined, grams: number | undefined, asBought: boolean): number | undefined {
  if (rupees === undefined || grams === undefined || !(rupees >= 1 && rupees <= 5000 && grams >= 1 && grams <= 10000)) return undefined;
  return (rupees * 100) / (asBought ? grams * food.yield : grams);
}

/** Foods that go together. Suggestions take one food from each list. */
const styles: Record<Exclude<Part, 'extra'>, string[]>[] = [
  {
    protein: ['dal', 'moong', 'rajma', 'chana', 'tofu', 'egg', 'chicken', 'fish', 'curd'],
    staple: ['rice', 'roti', 'millet', 'brown', 'potato', 'quinoa'],
    plant: ['spinach', 'gobi', 'peas', 'broccoli', 'cucumber', 'carrot', 'tomato'],
  },
  {
    protein: ['milk', 'curd', 'peanuts', 'almonds', 'egg'],
    staple: ['bread', 'corn', 'banana'],
    plant: ['banana', 'apple', 'orange', 'mango', 'watermelon', 'cucumber', 'tomato'],
  },
];

/** Foods a context allows. Home and hostel allow all; hostel limits the cooking instead. */
const menus: Partial<Record<Context, string[]>> = {
  restaurant: ['dal', 'rajma', 'chana', 'egg', 'chicken', 'fish', 'curd', 'rice', 'roti', 'potato', 'spinach', 'gobi', 'peas', 'cucumber', 'carrot', 'tomato', 'onion'],
  // Common fasting foods: no grains, pulses, eggs, meat or onion. Families differ, and the page says so.
  festival: ['milk', 'curd', 'peanuts', 'almonds', 'potato', 'cucumber', 'carrot', 'tomato', 'banana', 'apple', 'orange', 'mango', 'watermelon'],
};

/** Sample prices are whole rupees per 100 g, so their costs are exact. Costs from a person's own price round to the paisa. */
export const costPaise = ({ food, grams }: Item) => Math.round(food.price * grams);
/** 19.4 * 100 is a little under 1940 in floating point, so round to the paisa. */
export const toPaise = (rupees: number) => Math.round(rupees * 100);
export const formatRupees = (paise: number) => `₹${(paise / 100).toFixed(paise % 100 ? 2 : 0)}`;
export const portion = (food: Food): Item => ({ food, grams: food.grams });

const sumOf = (items: readonly Item[], key: Nutrient) => items.reduce((sum, i) => sum + ((i.food[key] ?? 0) * i.grams) / 100, 0);

export function plateTotals(items: readonly Item[]) {
  return { paise: items.reduce((sum, i) => sum + costPaise(i), 0), protein: sumOf(items, 'protein') };
}

/** Grams of protein for each rupee, or null when the plate has no cost. */
export function proteinPerRupee(items: readonly Item[]): number | null {
  const t = plateTotals(items);
  return t.paise > 0 ? (t.protein * 100) / t.paise : null;
}

/** The household measure for these grams, to the nearest quarter: "1½ small bowls". */
export function measureText({ food, grams }: Item): string {
  const [count, one, many] = food.measure;
  const quarters = Math.round((grams / food.grams) * count * 4);
  if (quarters < 1) return `less than ¼ ${one}`;
  const wholes = Math.floor(quarters / 4);
  return `${wholes || ''}${['', '¼', '½', '¾'][quarters % 4]} ${quarters > 4 ? many : one}`;
}

/** A food that only may contain an allergen is left out too. */
export const isExcluded = (food: Food, exclude: readonly string[]) => [food.id, food.allergen, ...food.mayContain].some((key) => key !== '' && exclude.includes(key));

/** The fastest allowed way to cook this food, 0 when there is nothing to cook, or null when it is not possible. */
export function cookMinutes(food: Food, f: Filters): number | null {
  if (!food.cook || f.context === 'restaurant') return 0;
  if (!f.canCook) return null;
  const times = (Object.keys(food.methods) as Equipment[])
    .filter((e) => (!f.equipment || f.equipment.includes(e)) && (f.context !== 'hostel' || e === 'microwave'))
    .map((e) => food.methods[e]!);
  return times.length ? Math.min(...times) : null;
}
/** The foods cooked one after another, which is the longest it should take. */
export const plateMinutes = (items: readonly Item[], f: Filters) => items.reduce((sum, i) => sum + (cookMinutes(i.food, f) ?? 0), 0);
const inTime = (items: readonly Item[], f: Filters) => f.minutes === undefined || plateMinutes(items, f) <= f.minutes;

/** Diet, exclusions, context, equipment and this food's own cooking time. The budget and total time belong to the whole plate. */
export function fits(food: Food, f: Filters): boolean {
  if (diets.indexOf(food.diet) > diets.indexOf(f.diet) || isExcluded(food, f.exclude)) return false;
  const menu = f.context && menus[f.context];
  if (menu && !menu.includes(food.id)) return false;
  const minutes = cookMinutes(food, f);
  if (minutes === null) return false;
  return f.minutes === undefined || (minutes <= f.minutes && !(food.soak && f.context !== 'restaurant'));
}

/** What to know before eating or cooking these foods. */
export function notesFor(items: readonly Item[], f: Filters): string[] {
  const list = (some: Item[]) => some.map((i) => i.food.name).join(', ');
  const varies = items.filter((i) => i.food.mayContain.length);
  const soak = f.context === 'restaurant' ? [] : items.filter((i) => i.food.soak);
  return [
    ...(varies.length ? [`${list(varies)}: ingredients vary and may include milk, egg or soy. Check the label and the green vegetarian mark.`] : []),
    ...(soak.length ? [`${list(soak)}: soak overnight first.`] : []),
  ];
}

export const validBudget = (rupees: number | undefined): rupees is number => rupees !== undefined && rupees >= 1 && rupees <= 2000;
export const validGrams = (grams: number | undefined): grams is number => grams !== undefined && grams >= 1 && grams <= 1000;
export const validPeople = (people: number | undefined): people is number => people !== undefined && Number.isInteger(people) && people >= 1 && people <= 20;

const scores: Record<Sort, (items: Item[]) => number> = {
  /** More protein first, with 1 g of protein worth 10 rupees. */
  balanced: (items) => {
    const t = plateTotals(items);
    return t.protein - t.paise / 1000;
  },
  before: (items) => sumOf(items, 'carbs') / 4 - sumOf(items, 'fat'),
  after: (items) => sumOf(items, 'protein') + sumOf(items, 'carbs') / 10,
  /** Per 10 rupees, to be on the same scale as the others. */
  value: (items) => (proteinPerRupee(items) ?? 0) * 10,
};
const best = <T,>(list: T[], value: (x: T) => number) => list.reduce<T | undefined>((top, x) => (top === undefined || value(x) > value(top) ? x : top), undefined);

export type Suggestions = { ok: true; plates: Item[][] } | { ok: false; error: string };

/** Up to three plates inside the budget, each with a different protein food, or the reason there are none. */
export function suggestPlates(f: Filters, catalogue: readonly Food[] = foods): Suggestions {
  if (!validBudget(f.budget)) return { ok: false, error: 'Enter an amount between ₹1 and ₹2000.' };
  const usable = catalogue.filter((food) => fits(food, f));
  const { have } = f;
  if (have && !usable.some((food) => have.includes(food.id))) return { ok: false, error: 'None of the foods you have fits your other choices.' };
  const hits = (p: Item[]) => (have ? p.filter((i) => have.includes(i.food.id)).length : 0);
  const pick = (ids: string[]) => usable.filter((food) => ids.includes(food.id));
  const all = styles
    .flatMap((s) =>
      pick(s.protein).flatMap((protein) =>
        pick(s.staple).flatMap((staple) =>
          pick(s.plant)
            .filter((plant) => plant.id !== staple.id)
            .map((plant) => [protein, staple, plant].map(portion)),
        ),
      ),
    )
    .filter((p) => inTime(p, f) && (!have || hits(p) > 0));
  const cheapest = best(all, (p) => -plateTotals(p).paise);
  if (!cheapest) {
    const cooks = f.context !== 'restaurant';
    const tips = [
      'leaving out fewer foods',
      ...(cooks && f.canCook && (f.minutes !== undefined || f.equipment || f.context === 'hostel') ? ['more time or equipment'] : []),
      ...(f.context && f.context !== 'home' ? ['another place'] : []),
    ];
    return { ok: false, error: `No plate fits these food choices. Try ${tips.join(', or ')}${f.canCook || !cooks ? '' : ', or turn on cooking'}.` };
  }
  const affordable = all.filter((p) => plateTotals(p).paise <= toPaise(f.budget));
  if (!affordable.length) {
    return { ok: false, error: `No plate fits ${formatRupees(toPaise(f.budget))}. The cheapest one for your choices is about ${formatRupees(plateTotals(cheapest).paise)}.` };
  }

  // Foods at home come before any other order.
  const rank = (p: Item[]) => hits(p) * 1000 + scores[f.sort ?? 'balanced'](p);
  const plates: Item[][] = [];
  const used = new Set<string>();
  while (plates.length < 3) {
    // A food already suggested costs 4 points, so the three plates differ.
    const next = best(
      affordable.filter(([protein]) => !used.has(protein.food.id)),
      (p) => rank(p) - 4 * p.filter((i) => used.has(i.food.id)).length,
    );
    if (!next) break;
    plates.push(next);
    next.forEach((i) => used.add(i.food.id));
  }
  return { ok: true, plates: plates.sort((a, b) => rank(b) - rank(a)) };
}

export const partLabels: Record<Part, string> = { protein: 'Protein foods', staple: 'Rice, roti and other staples', plant: 'Vegetables and fruit', extra: 'Extras' };
const gapText = { protein: 'a protein food', plant: 'a vegetable or fruit', staple: 'a staple such as rice or roti' };

export type Fix = { add: Item | null; message: string };

/** Thali Fix: one addition that fills a missing part and keeps the whole plate inside the budget and cooking time. */
export function thaliFix(items: readonly Item[], f: Filters, catalogue: readonly Food[] = foods): Fix {
  const gaps = (['protein', 'plant', 'staple'] as const).filter((part) => !items.some((i) => i.food.part === part));
  if (!gaps.length) return { add: null, message: 'Your plate has a protein food, a staple and a vegetable or fruit.' };
  if (!validBudget(f.budget)) return { add: null, message: 'Enter an amount for this meal to get a suggestion.' };
  const left = toPaise(f.budget) - plateTotals(items).paise;
  const matching = styles.filter((s) => items.some((i) => s.protein.includes(i.food.id)));
  for (const part of gaps) {
    const options = catalogue
      .filter((food) => food.part === part && fits(food, f) && !items.some((i) => i.food.id === food.id) && (!matching.length || matching.some((s) => s[part].includes(food.id))))
      .map(portion)
      .filter((i) => costPaise(i) <= left && inTime([...items, i], f));
    const add = best(options, (i) => scores.balanced([i]));
    if (add) return { add, message: `Your plate has no ${gapText[part].replace(/^a /, '')} yet.` };
  }
  return { add: null, message: `Your plate could use ${gapText[gaps[0]]}, but none fits your choices and the amount left.` };
}

/** What a swap keeps the same. A staple is matched on carbohydrate, and vegetables and fruit on weight. */
export const swapBasis = { protein: 'the same protein', staple: 'the same carbohydrate', plant: 'the same weight', extra: '' };

/** Up to three replacements for one food, cheapest first, with the portion adjusted. The whole plate stays inside every choice. */
export function swapsFor(items: readonly Item[], index: number, f: Filters, catalogue: readonly Food[] = foods): Item[] {
  const from = items[index];
  if (!from || !validBudget(f.budget) || !items.every((i) => validGrams(i.grams))) return [];
  const { part } = from.food;
  if (part === 'extra') return [];
  const key = part === 'protein' ? 'protein' : part === 'staple' ? 'carbs' : null;
  const gramsOf = (food: Food) => {
    if (!key) return from.grams;
    const has = from.food[key];
    const gives = food[key];
    return has && gives ? Math.round((has * from.grams) / gives / 5) * 5 : 0;
  };
  return catalogue
    .filter((food) => fits(food, f) && !items.some((i) => i.food.id === food.id) && styles.some((s) => s[part].includes(from.food.id) && s[part].includes(food.id)))
    .map((food) => ({ food, grams: gramsOf(food) }))
    .filter((swap) => {
      // Not a realistic amount to eat, such as 700 g of curd in place of chicken.
      if (!validGrams(swap.grams) || (key && (swap.grams < swap.food.grams / 2 || swap.grams > swap.food.grams * 3))) return false;
      const plate = items.map((i, n) => (n === index ? swap : i));
      return plateTotals(plate).paise <= toPaise(f.budget) && inTime(plate, f);
    })
    .sort((a, b) => costPaise(a) - costPaise(b))
    .slice(0, 3);
}

/** `items` are grams served, for the whole recipe. */
export type Recipe = { id: string; name: string; serves: number; items: [id: string, grams: number][]; how: string };

// Simple home recipes written for FitSphere. Oil, salt and spices are not counted, and the page says so.
export const recipes: Recipe[] = [
  { id: 'dal-chawal', name: 'Dal chawal with palak', serves: 4, items: [['dal', 480], ['rice', 600], ['spinach', 320], ['onion', 80], ['tomato', 120]], how: 'Cook the dal and rice. Fry the onion and tomato, add the spinach, then stir in the dal.' },
  { id: 'rajma-chawal', name: 'Rajma chawal', serves: 4, items: [['rajma', 480], ['rice', 600], ['onion', 160], ['tomato', 240]], how: 'Soak the rajma overnight, then boil until soft. Simmer in fried onion and tomato. Serve with rice.' },
  { id: 'chole-roti', name: 'Chole with roti and cucumber', serves: 4, items: [['chana', 480], ['roti', 320], ['onion', 160], ['tomato', 240], ['cucumber', 320]], how: 'Soak the chickpeas overnight, then boil until soft. Simmer in fried onion and tomato.' },
  { id: 'aloo-gobi', name: 'Aloo gobi with roti and curd', serves: 4, items: [['potato', 400], ['gobi', 400], ['roti', 320], ['curd', 400], ['onion', 80]], how: 'Fry the onion. Add the potato and cauliflower, cover, and cook until soft.' },
  { id: 'matar-tofu', name: 'Matar tofu with rice', serves: 4, items: [['tofu', 400], ['peas', 320], ['rice', 600], ['onion', 80], ['tomato', 240]], how: 'Fry the onion and tomato, add the peas, then warm the tofu in the sauce.' },
  { id: 'egg-curry', name: 'Egg curry with rice', serves: 4, items: [['egg', 400], ['rice', 600], ['onion', 160], ['tomato', 240]], how: 'Boil the eggs for 12 minutes. Simmer them in fried onion and tomato.' },
  { id: 'chicken-rice', name: 'Chicken with rice and peas', serves: 4, items: [['chicken', 400], ['rice', 600], ['peas', 320], ['onion', 80]], how: 'Fry the onion, add the chicken and cook until no pink is left. Add the peas.' },
  { id: 'fruit-curd', name: 'Fruit and curd bowl', serves: 4, items: [['curd', 600], ['banana', 400], ['apple', 240]], how: 'Cut the fruit and stir it into the curd.' },
];

/** The recipe scaled from its own yield to this many people. */
export const recipeItems = (recipe: Recipe, people: number, catalogue: readonly Food[] = foods): Item[] =>
  recipe.items.map(([id, grams]) => ({ food: catalogue.find((f) => f.id === id)!, grams: Math.round((grams * people) / recipe.serves) }));

/** Every ingredient fits, and the cost for each person is inside the budget for this meal. */
export function recipeFits(recipe: Recipe, people: number, f: Filters, catalogue: readonly Food[] = foods): boolean {
  if (!validPeople(people) || !validBudget(f.budget) || f.context === 'restaurant') return false;
  const items = recipeItems(recipe, people, catalogue);
  return items.every((i) => fits(i.food, f)) && inTime(items, f) && plateTotals(items).paise <= toPaise(f.budget) * people;
}

export type GroceryLine = Item & { /** Whole grams to buy, before peeling and cooking. */ buyGrams: number; paise: number };

/** One line for each food across all meals. The total is the sum of the lines, for the amount used and not for full packs. */
export function groceryList(meals: readonly (readonly Item[])[]): { lines: GroceryLine[]; paise: number } {
  const byId = new Map<string, Item>();
  for (const { food, grams } of meals.flat()) byId.set(food.id, { food, grams: (byId.get(food.id)?.grams ?? 0) + grams });
  // The small amount stops floating point from adding a gram: 480 / 2.4 must be 200.
  const lines = [...byId.values()].map((i) => ({ ...i, buyGrams: Math.ceil(i.grams / i.food.yield - 1e-6), paise: costPaise(i) }));
  return { lines, paise: lines.reduce((sum, l) => sum + l.paise, 0) };
}
