// Food journal (docs/plans/nutrition-four-phases.md, phase 4). Pure: journal-store.ts does the reading and writing, on the device only.
// Holds foods, grams, water and a goal the person chose. Never body weight, budget or allergies.
import { logFood } from './log-foods';
import { fits, foods, formatRupees, plateMinutes, plateTotals, toPaise, validBudget, validGrams, type Filters, type Food, type Item } from './nutrition-plate';

export const journalModes = { simple: 'Simple', smart: 'Smart', advanced: 'Advanced' };
export type JournalMode = keyof typeof journalModes;
export const slots = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' };
export type Slot = keyof typeof slots;

/** `day` is a calendar day where the person is, as YYYY-MM-DD. */
export type Meal = { id: string; day: string; slot: Slot; items: [food: string, grams: number][] };
/** `water` is ml by day. A missing day is unknown, not zero. */
export type Journal = { mode: JournalMode; goal: number | null; meals: Meal[]; water: Readonly<Record<string, number>> };
export const emptyJournal: Journal = { mode: 'simple', goal: null, meals: [], water: {} };

export const KEEP_DAYS = 90;
export const MAX_WATER_ML = 10_000;
export const validGoal = (grams: unknown): grams is number => typeof grams === 'number' && grams >= 20 && grams <= 300;

const pad = (n: number) => String(n).padStart(2, '0');
/** The person's own calendar day, not the UTC one. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** Counts calendar days, so a 23-hour or 25-hour day is still one day. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const validDay = (day: unknown): day is string => typeof day === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(day) && addDays(day, 0) === day;
export const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const slotAt = (hour: number): Slot => (hour >= 4 && hour < 11 ? 'breakfast' : hour >= 11 && hour < 16 ? 'lunch' : hour >= 16 && hour < 19 ? 'snack' : 'dinner');

/** `epoch` is new each time saving is turned on, so a tab can tell that the history it shows was erased. */
export type Saved = { epoch: string; journal: Journal };

export const serializeJournal = ({ epoch, journal: { mode, goal, meals, water } }: Saved) => JSON.stringify({ version: 1, epoch, mode, goal, meals, water });

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function readMeal(x: unknown): Meal | null {
  if (!isRecord(x) || typeof x.id !== 'string' || !x.id || !validDay(x.day) || typeof x.slot !== 'string' || !Object.hasOwn(slots, x.slot) || !Array.isArray(x.items) || !x.items.length) return null;
  const items: Meal['items'] = [];
  for (const item of x.items as unknown[]) {
    if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'number' || !validGrams(item[1])) return null;
    items.push([item[0], item[1]]);
  }
  return { id: x.id, day: x.day, slot: x.slot as Slot, items };
}

/** Null when any part is damaged or from another version. Nothing is repaired or guessed. */
export function parseJournal(raw: string): Saved | null {
  let x: unknown;
  try {
    x = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(x) || x.version !== 1 || typeof x.epoch !== 'string' || !x.epoch || typeof x.mode !== 'string' || !Object.hasOwn(journalModes, x.mode)) return null;
  if ((x.goal !== null && !validGoal(x.goal)) || !Array.isArray(x.meals) || !isRecord(x.water)) return null;
  const meals = x.meals.map(readMeal);
  const water = Object.entries(x.water);
  if (meals.includes(null) || !water.every(([day, ml]) => validDay(day) && typeof ml === 'number' && ml > 0 && ml <= MAX_WATER_ML)) return null;
  return { epoch: x.epoch, journal: { mode: x.mode as JournalMode, goal: x.goal as number | null, meals: meals as Meal[], water: Object.fromEntries(water) as Record<string, number> } };
}

/** Drops days older than KEEP_DAYS. */
export function prune(j: Journal, today: string): Journal {
  const first = addDays(today, 1 - KEEP_DAYS);
  return { ...j, meals: j.meals.filter((m) => m.day >= first), water: Object.fromEntries(Object.entries(j.water).filter(([day]) => day >= first)) };
}

// Each change works on the newest journal, so two tabs do not undo each other's work.
/** Adding a meal that is already there changes nothing. */
export const addMeal = (meal: Meal) => (j: Journal): Journal => (j.meals.some((m) => m.id === meal.id) ? j : { ...j, meals: [...j.meals, meal] });
export const removeMeal = (id: string) => (j: Journal): Journal => ({ ...j, meals: j.meals.filter((m) => m.id !== id) });
/** A negative amount takes water off. A day with none left is unknown again. */
export const addWater = (day: string, ml: number) => (j: Journal): Journal => {
  const total = Math.min(MAX_WATER_ML, (j.water[day] ?? 0) + ml);
  const others = Object.entries(j.water).filter(([key]) => key !== day);
  return { ...j, water: Object.fromEntries(total > 0 ? [...others, [day, total]] : others) };
};
export const mergeInto = (from: Journal) => (j: Journal): Journal =>
  Object.entries(from.water).reduce((next, [day, ml]) => addWater(day, ml)(next), from.meals.reduce((next, meal) => addMeal(meal)(next), j));

/**
 * A food that is not in our list, under the name the person typed. Its values are for 100 g, from the pack, and null when not given.
 * It is kept as its own id in `Meal.items`, so journals saved before this still open, and nothing about them changes.
 */
export type OwnFood = { name: string; protein: number | null; kcal: number | null };
export const cleanName = (name: string) => name.replace(/[|\s]+/g, ' ').trim().slice(0, 60).trim();
export const ownFoodId = ({ name, protein, kcal }: OwnFood) => `own|${cleanName(name)}|${protein ?? ''}|${kcal ?? ''}`;

/** Null for a food in our list, and for anything damaged. */
export function ownFood(id: string): OwnFood | null {
  const [tag, name, protein, kcal, ...rest] = id.split('|');
  if (tag !== 'own' || !name || protein === undefined || kcal === undefined || rest.length) return null;
  const read = (text: string, max: number) => (text === '' ? null : Number(text) >= 0 && Number(text) <= max ? Number(text) : undefined);
  const [p, k] = [read(protein, 100), read(kcal, 900)];
  return p === undefined || k === undefined ? null : { name, protein: p, kcal: k };
}

type Nutrient = 'protein' | 'carbs' | 'fat' | 'kcal';
/** Values for 100 g. Undefined when we do not know this food now. */
const valuesOf = (id: string): Partial<Record<Nutrient, number | null>> | undefined => foods.find((f) => f.id === id) ?? logFood(id) ?? ownFood(id) ?? undefined;

// Remove floating-point noise at half-gram boundaries after summing, never per serving.
const stableTotal = (value: number) => Number(value.toFixed(8));

/** The sum of one value where it is known. `amount` is null when no food has it, and `unknown` counts the foods left out. */
export function knownTotal(meals: readonly Pick<Meal, 'items'>[], key: 'protein' | 'kcal'): { amount: number | null; unknown: number } {
  let amount: number | null = null;
  let unknown = 0;
  for (const [id, grams] of meals.flatMap((m) => m.items)) {
    const value = valuesOf(id)?.[key];
    if (value === null || value === undefined) unknown++;
    else amount = (amount ?? 0) + (value * grams) / 100;
  }
  return { amount: amount === null ? null : stableTotal(amount), unknown };
}

/** `missing` counts foods the planner cannot use: those only in the log list, the person's own foods, and foods we no longer have. */
export function itemsOf(meal: Pick<Meal, 'items'>, catalogue: readonly Food[] = foods): { items: Item[]; missing: number } {
  const items = meal.items.flatMap(([id, grams]) => {
    const food = catalogue.find((f) => f.id === id);
    return food ? [{ food, grams }] : [];
  });
  return { items, missing: meal.items.length - items.length };
}

export function mealText(meal: Pick<Meal, 'items'>): string {
  const { items, missing } = itemsOf(meal);
  const own = meal.items.flatMap(([id, grams]) => {
    const food = logFood(id) ?? ownFood(id);
    return food ? [`${food.name} ${grams} g`] : [];
  });
  const gone = missing - own.length;
  return [...items.map((i) => `${i.food.name} ${i.grams} g`), ...own, ...(gone ? [`${gone} not in our list now`] : [])].join(', ');
}

/** `partial` means that some values are unknown, so the real total is higher. */
export type Totals = { protein: number; carbs: number; fat: number; kcal: number; partial: boolean };

export function totalsOf(meals: readonly Pick<Meal, 'items'>[]): Totals {
  const total: Totals = { protein: 0, carbs: 0, fat: 0, kcal: 0, partial: false };
  for (const [id, grams] of meals.flatMap((m) => m.items)) {
    const values = valuesOf(id);
    for (const key of ['protein', 'carbs', 'fat', 'kcal'] as const) {
      const value = values?.[key];
      if (value === null || value === undefined) total.partial = true;
      else total[key] += (value * grams) / 100;
    }
  }
  for (const key of ['protein', 'carbs', 'fat', 'kcal'] as const) total[key] = stableTotal(total[key]);
  return total;
}

/** Empty in Simple, which has no nutrition numbers. */
export function totalsText(t: Totals, mode: JournalMode): string {
  if (mode === 'simple') return '';
  const parts = mode === 'smart' ? [`${Math.round(t.protein)} g protein`] : [`${Math.round(t.kcal)} kcal`, `${Math.round(t.protein)} g protein`, `${Math.round(t.carbs)} g carbs`, `${Math.round(t.fat)} g fat`];
  return `about ${parts.join(', ')}${t.partial ? ' (some values are unknown)' : ''}`;
}

export type Day = { day: string; meals: Meal[]; /** Null when nothing was logged. */ totals: Totals | null; ml: number | null };

/** The last `count` days with today at the end. A day with nothing logged stays unknown. */
export function lastDays(j: Journal, today: string, count: number): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i + 1 - count);
    const meals = j.meals.filter((m) => m.day === day);
    return { day, meals, totals: meals.length ? totalsOf(meals) : null, ml: j.water[day] ?? null };
  });
}

/** The average of days with food only. Unknown days never pull it down. */
export function averageOf(days: readonly Day[]): { days: number; totals: Totals } | null {
  const known = days.flatMap((d) => (d.totals ? [d.totals] : []));
  if (!known.length) return null;
  const mean = (key: 'protein' | 'carbs' | 'fat' | 'kcal') => known.reduce((sum, t) => sum + t[key], 0) / known.length;
  return { days: known.length, totals: { protein: mean('protein'), carbs: mean('carbs'), fat: mean('fat'), kcal: mean('kcal'), partial: known.some((t) => t.partial) } };
}

const foodsKey = (meal: Meal) => meal.items.map(([id]) => id).sort().join(' ');

/** The newest meals first. The same foods show once, with their newest amounts. */
export function recentMeals(meals: readonly Meal[], limit = 4): Meal[] {
  const seen = new Set<string>();
  return meals
    .map((meal, at) => ({ meal, at }))
    .sort((a, b) => b.meal.day.localeCompare(a.meal.day) || b.at - a.at)
    .filter(({ meal }) => {
      const key = foodsKey(meal);
      const first = !seen.has(key);
      seen.add(key);
      return first;
    })
    .slice(0, limit)
    .map(({ meal }) => meal);
}

export type Usual = { meal: Meal; times: number };

/** Meals with the same foods count as one, with the newest amounts. The most frequent come first, then the newest. */
export function usualMeals(meals: readonly Meal[], limit = 5): Usual[] {
  const groups = new Map<string, Usual & { at: number }>();
  meals.forEach((meal, at) => {
    const key = foodsKey(meal);
    const old = groups.get(key);
    const newest = !old || meal.day >= old.meal.day;
    groups.set(key, { times: (old?.times ?? 0) + 1, meal: newest ? meal : old.meal, at: newest ? at : old.at });
  });
  return [...groups.values()]
    .sort((a, b) => b.times - a.times || b.meal.day.localeCompare(a.meal.day) || b.at - a.at)
    .slice(0, limit)
    .map(({ meal, times }) => ({ meal, times }));
}

/** An old meal checked against today's choices and prices. It can be repeated only when `problems` is empty. */
export function checkRepeat(meal: Pick<Meal, 'items'>, f: Filters, catalogue: readonly Food[] = foods): { items: Item[]; problems: string[] } {
  const { items, missing } = itemsOf(meal, catalogue);
  const clashes = items.filter((i) => !fits(i.food, f));
  const { paise } = plateTotals(items);
  const minutes = plateMinutes(items, f);
  const problems = [
    ...(missing || !items.length || !items.every((i) => validGrams(i.grams)) ? ['Has a food or amount that we cannot use now.'] : []),
    ...(clashes.length ? [`Does not match your choices: ${clashes.map((i) => i.food.name).join(', ')}.`] : []),
    ...(!validBudget(f.budget) ? ['Enter an amount for this meal first.'] : paise > toPaise(f.budget) ? [`Costs about ${formatRupees(paise)} now, over your amount.`] : []),
    ...(f.minutes !== undefined && minutes > f.minutes ? [`Can take ${minutes} minutes to cook, more than your limit.`] : []),
  ];
  return { items, problems };
}

/** The exact text the person sees first and then shares. It holds only what the chosen mode shows. */
export function shareText(j: Journal, today: string, count: 1 | 7): string {
  const days = lastDays(j, today, count);
  const from = days[0].day;
  const lines = ['My food journal from FitSphere', `${count === 1 ? '' : `${dayLabel(from)} ${from.slice(0, 4)} to `}${dayLabel(today)} ${today.slice(0, 4)}`, 'Amounts and food values are estimates.'];
  if (j.mode !== 'simple' && j.goal !== null) lines.push(`My own protein goal: ${j.goal} g a day`);
  for (const d of days) {
    lines.push('', dayLabel(d.day));
    if (!d.totals) lines.push('Food: unknown, nothing logged');
    for (const m of d.meals) lines.push(`${slots[m.slot]}: ${mealText(m)}`);
    if (j.mode === 'simple') continue;
    if (d.totals) lines.push(`Logged food: ${totalsText(d.totals, j.mode)}`);
    lines.push(`Water: ${d.ml === null ? 'unknown, nothing logged' : `${d.ml} ml logged`}`);
  }
  return lines.join('\n');
}

const decodeBase64Url = (text: string) => atob(text.replace(/-/g, '+').replace(/_/g, '/'));

/**
 * Whose journal to show, from the sign-in cookie: "guest", "user-<id>", or "unknown" when it cannot be read.
 * It only keeps histories apart in one browser. It is not a security check and gives no access to anything.
 */
export function accountFrom(cookies: string): string {
  const parts = new Map<string, string>();
  for (const pair of cookies.split(/;\s*/)) {
    const at = pair.indexOf('=');
    const name = pair.slice(0, Math.max(at, 0));
    if (/^sb-.+-auth-token(\.\d+)?$/.test(name) && pair.length > at + 1) parts.set(name, pair.slice(at + 1));
  }
  if (!parts.size) return 'guest';
  const bases = new Set([...parts.keys()].map((name) => name.replace(/\.\d+$/, '')));
  if (bases.size > 1) return 'unknown';
  const [base] = bases;
  try {
    // A long session is split into .0, .1 and so on.
    let value = parts.get(base) ?? '';
    if (!value) for (let i = 0; parts.has(`${base}.${i}`); i++) value += parts.get(`${base}.${i}`);
    value = decodeURIComponent(value);
    const session = JSON.parse(value.startsWith('base64-') ? decodeBase64Url(value.slice(7)) : value) as { access_token: string };
    const { sub } = JSON.parse(decodeBase64Url(session.access_token.split('.')[1])) as { sub?: unknown };
    return typeof sub === 'string' && /^[\w-]{8,64}$/.test(sub) ? `user-${sub}` : 'unknown';
  } catch {
    return 'unknown';
  }
}
