// Typed, scanned and photo food entry (docs/plans/nutrition-four-phases.md, phase 3). Pure and on the device: nothing is stored or sent.
// The rule everywhere: a word we do not know, or an amount that could mean two things, is a question for the person and never a guess.
import { isPlainTikka, logFood, logFoods, plainTikka, type LogFood } from './log-foods';
import { parseDecimal } from './nutrition';
import { foods, measureText, portion, validGrams, type Food } from './nutrition-plate';

type Unit = 'g' | 'kg' | 'ml' | 'bowl' | 'glass' | 'slice' | 'handful' | 'piece' | 'block' | 'plate' | 'other';
type Word = { raw: string } & (
  | { kind: 'num'; value: number; article?: boolean }
  /** "sava do" is 2 + ¼. `alone` is its value with no number after it. */
  | { kind: 'mark'; add: number; alone: number }
  | { kind: 'unit'; unit: Unit }
  | { kind: 'food'; id: string }
  | { kind: 'and' | 'stop' | 'no' | 'raw' | 'size' | 'fill' | 'unknown' }
);
type Meaning = Word extends infer W ? (W extends Word ? Omit<W, 'raw'> : never) : never;

/** One spelling for each word: Hindi letters with a dot can be typed in two ways, and ०-९ are digits. */
const clean = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/’/g, "'")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));

const vocabulary: [words: string, meaning: Meaning][] = [];
const put = (words: string, meaning: Meaning) => {
  vocabulary.push([words, meaning]);
};
/** The planner knows only foods.json. The meal log also knows log-foods.ts. */
export type Catalogue = 'plate' | 'log';
/** Built when something is first read, so opening the page does not wait for it. A later word replaces an earlier one. */
const dictionaries: Partial<Record<Catalogue, Map<string, Meaning>>> = {};
const buildDictionary = (catalogue: Catalogue) => {
  const extra = catalogue === 'log' ? [[plainTikka, { kind: 'unknown' }] as [string, Meaning], ...logFoods.filter((f) => f.words).map((f): [string, Meaning] => [f.name + ', ' + f.words, { kind: 'food', id: f.id }])] : [];
  return new Map([...vocabulary, ...extra].flatMap(([words, meaning]) => words.split(',').map((w): [string, Meaning] => [clean(w.trim()), meaning])));
};

const names: Record<string, string> = {
  rice: 'rice, white rice, chaval',
  brown: 'brown rice, brown chawal',
  millet: 'millet, बाजरा',
  quinoa: 'quinoa',
  corn: 'corn, makka, भुट्टा',
  potato: 'potato, potatoes, aaloo',
  roti: 'roti, rotis, rotiyan, chapatis, phulka, phulke, रोटियां, रोटियाँ, चपाती',
  bread: 'bread, whole wheat bread, ब्रेड',
  dal: 'dal, lentil, lentils',
  moong: 'moong, mung, mung bean, mung beans',
  rajma: 'rajma, kidney bean, kidney beans',
  chana: 'chana, chickpea, chickpeas, chhole, kabuli chana',
  tofu: 'tofu',
  egg: 'egg, eggs, anda, अण्डा, अण्डे',
  chicken: 'chicken, chicken breast',
  fish: 'fish, tilapia, machhli, मछली',
  curd: 'curd, yoghurt',
  milk: 'milk, whole milk',
  peanuts: 'peanut, peanuts, mungfali, मूंगफली, मूँगफली',
  almonds: 'almond, almonds, बादाम',
  spinach: 'spinach',
  gobi: 'gobi, phool gobi, cauliflower, गोभी, फूलगोभी',
  peas: 'peas, green peas, मटर',
  broccoli: 'broccoli',
  cucumber: 'cucumber, cucumbers, khira',
  carrot: 'carrot, carrots, गाजर',
  tomato: 'tomato, tomatoes, टमाटर',
  banana: 'banana, bananas, kele, केले',
  apple: 'apple, apples, सेब',
  orange: 'orange, oranges, संतरा, संतरे',
  mango: 'mango, mangoes, mangos',
  watermelon: 'watermelon, तरबूज',
  onion: 'onion, onions, pyaaz, प्याज, प्याज़',
};
for (const f of foods) {
  put(names[f.id] ?? f.id, { kind: 'food', id: f.id });
  for (const alias of f.aliases.split(' ').filter(Boolean)) put(alias, { kind: 'food', id: f.id });
}
// Different foods whose names are made of foods we do have.
put('chana dal, चना दाल, moong dal, मूंग दाल, almond milk, badam milk, badam doodh, soy milk, bajra roti, बाजरा रोटी, bajre ki roti, banana bread, milk bread, egg bread, tomato rice, egg rice', { kind: 'unknown' });

['zero, शून्य', 'one, ek, एक', 'two, do, दो', 'three, teen, तीन', 'four, char, chaar, चार', 'five, panch, paanch, पांच, पाँच', 'six, che, chhe, chhah, छह, छः', 'seven, saat, सात', 'eight, aath, आठ', 'nine, nau, नौ', 'ten, das, dus, दस'].forEach((w, value) => put(w, { kind: 'num', value }));
put('a, an', { kind: 'num', value: 1, article: true });
put('half, adha, aadha, adhi, aadhi, aadhe, आधा, आधी, आधे', { kind: 'num', value: 0.5 });
put('quarter', { kind: 'num', value: 0.25 });
put('paun, pauna, पौन, पौना', { kind: 'num', value: 0.75 });
put('dedh, डेढ़', { kind: 'num', value: 1.5 });
put('dhai, dhaai, adhai, ढाई', { kind: 'num', value: 2.5 });
put('sava, savaa, सवा', { kind: 'mark', add: 0.25, alone: 1.25 });
put('sadhe, saadhe, sade, saade, साढ़े', { kind: 'mark', add: 0.5, alone: Number.NaN });
put('paune, पौने', { kind: 'mark', add: -0.25, alone: Number.NaN });

put('g, gm, gms, gram, grams, ग्राम', { kind: 'unit', unit: 'g' });
put('kg, kgs, kilo, kilos, किलो', { kind: 'unit', unit: 'kg' });
put('ml, एमएल', { kind: 'unit', unit: 'ml' });
put('bowl, bowls, katori, katoris, katoriyan, कटोरी', { kind: 'unit', unit: 'bowl' });
put('glass, glasses, gilas, गिलास', { kind: 'unit', unit: 'glass' });
put('slice, slices, स्लाइस', { kind: 'unit', unit: 'slice' });
put('handful, handfuls, mutthi, muthi, मुट्ठी', { kind: 'unit', unit: 'handful' });
put('piece, pieces, pc, pcs, tukda, tukde, टुकड़ा, टुकड़े', { kind: 'unit', unit: 'piece' });
put('block, blocks', { kind: 'unit', unit: 'block' });
put('plate, plates, प्लेट', { kind: 'unit', unit: 'plate' });
put('cup, cups, कप, spoon, spoons, tbsp, tsp, chammach, चम्मच, packet, packets, पैकेट', { kind: 'unit', unit: 'other' });

put('and, aur, और, with, plus, saath, sath, साथ', { kind: 'and' });
put('|', { kind: 'stop' });
put("no, not, without, neither, nor, don't, dont, didn't, didnt, bina, bagair, nahi, nahin, mat, बिना, बगैर, नहीं, नही, मत", { kind: 'no' });
put('raw, uncooked, dry, kacha, kaccha, kachcha, kache, कच्चा, कच्ची, कच्चे', { kind: 'raw' });
put('medium, large, big, bada, badi, bade, बड़ा, बड़ी, बड़े', { kind: 'size' });
put(
  'of, the, my, i, ate, had, eat, have, today, for, breakfast, lunch, dinner, boiled, cooked, steamed, plain, small, ka, ki, ke, maine, khaya, khayi, khaye, piya, hai, aaj, ubla, uble, sada, saada, chhota, chhoti, का, की, के, मैंने, खाया, खाई, खाए, पिया, है, आज, उबला, उबले, सादा, छोटा, छोटी',
  { kind: 'fill' },
);

const glyphs: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4' };

function numberOf(token: string): number {
  const fraction = /^(\d+)\/(\d+)$/.exec(token);
  if (!fraction) return parseDecimal(token) ?? Number.NaN;
  return Number(fraction[2]) ? Number(fraction[1]) / Number(fraction[2]) : Number.NaN;
}

function read(text: string, catalogue: Catalogue): Word[] {
  // No lookbehind here: older iPhones cannot load a page that has one.
  const tokens = clean(text)
    .replace(/[½¼¾]/g, (c) => ` ${glyphs[c]} `)
    .replace(/(\d)\s*\/\s*(?=\d)/g, '$1/')
    .replace(/[()[\]"*•:]/g, ' ')
    .replace(/(^|\s)-(?=\s)/g, ' ')
    .replace(/[+&]/g, ' and ')
    .replace(/[\n;।]|,(?!\d)|\.(?!\d)/g, ' | ')
    .replace(/([^\d\s]),/g, '$1 | ')
    .replace(/(\d)(?=\p{L})/gu, '$1 ')
    .replace(/([\p{L}\p{M}])(?=\d)/gu, '$1 ')
    .replace(/([\p{L}\p{M}])-(?=\p{L})/gu, '$1 ')
    .split(/\s+/)
    .filter(Boolean);
  const known = (dictionaries[catalogue] ??= buildDictionary(catalogue));
  const words: Word[] = [];
  for (let i = 0; i < tokens.length; ) {
    let size = 3;
    while (size > 1 && !known.has(tokens.slice(i, i + size).join(' '))) size--;
    const raw = tokens.slice(i, i + size).join(' ');
    const meaning: Meaning = known.get(raw) ?? (/^[-.]?\d/.test(raw) ? { kind: 'num', value: numberOf(raw) } : { kind: 'unknown' });
    words.push({ ...meaning, raw } as Word);
    i += size;
  }
  return words;
}

/** Splits at commas, new lines and "and". "One and a half" stays together. */
function segmentsOf(words: Word[]): Word[][] {
  const segments: Word[][] = [[]];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const current = segments[segments.length - 1];
    if (word.kind !== 'and' && word.kind !== 'stop') {
      current.push(word);
      continue;
    }
    const before = current[current.length - 1];
    const next = words[i + 1];
    const step = next?.kind === 'num' && next.article ? 2 : 1;
    const part = words[i + step];
    if (word.kind === 'and' && before?.kind === 'num' && Number.isInteger(before.value) && before.value >= 1 && part?.kind === 'num' && part.value > 0 && part.value < 1) {
      current[current.length - 1] = { kind: 'num', value: before.value + part.value, raw: `${before.raw} ${word.raw} ${part.raw}` };
      i += step;
    } else segments.push([]);
  }
  return segments.filter((s) => s.some((w) => w.kind !== 'fill'));
}

const isAmount = (w: Word) => w.kind === 'num' || w.kind === 'mark' || w.kind === 'unit';

/** "Roti palak paneer" is a roti and a dish we know. Together they are not one new dish. */
const besideDish = (id: string) => id === 'roti' || id === 'rice' || logFood(id)?.recipe !== undefined;

/** "Paneer tikka" has no food values until the person says dry or gravy, but it is one dish. Only the meal log knows the name. */
const isDish = (w: Word) => w.kind === 'food' || isPlainTikka(w.raw);

/** "Matar paneer" and "aloo paratha" are dishes of their own, so foods side by side become one unknown word when one is from the log list. */
function joinDishes(segment: Word[]): Word[] {
  const joined: Word[] = [];
  for (let i = 0; i < segment.length; ) {
    let end = i;
    while (end < segment.length && !isAmount(segment[end]) && segment[end].kind !== 'no') end++;
    const run = segment.slice(i, end);
    const dishes = run.filter(isDish);
    const apart = run.every((w) => w.kind === 'fill' || w.kind === 'size' || (w.kind === 'food' ? besideDish(w.id) : isDish(w)));
    if (dishes.length > 1 && dishes.some((w) => w.kind !== 'food' || logFood(w.id)) && !apart) joined.push({ kind: 'unknown', raw: run.filter((w) => w.kind !== 'fill').map((w) => w.raw).join(' ') });
    else joined.push(...run);
    if (end < segment.length) joined.push(segment[end]);
    i = end + 1;
  }
  return joined;
}

/** One group for each food. A new group starts at an amount or a food once the group has its food. */
function groupsOf(segment: Word[]): Word[][] {
  const groups: Word[][] = [[]];
  let hasFood = false;
  for (const word of segment) {
    if (hasFood && (isAmount(word) || isDish(word))) {
      groups.push([]);
      hasFood = false;
    }
    groups[groups.length - 1].push(word);
    hasFood ||= isDish(word);
  }
  // "2 roti paneer bhurji 150g": the weight at the end is for the food just before it, when that one has no amount yet.
  const [before, end] = groups.slice(-2);
  if (end && !end.some((w) => isDish(w) || w.kind === 'unknown') && !before.some(isAmount)) groups.splice(-2, 2, [...before, ...end]);
  return groups;
}

/** Undefined when there is no number, NaN when the numbers could mean more than one thing. */
function countOf(group: Word[]): number | undefined {
  const all = group.flatMap((w, at) => (w.kind === 'num' || w.kind === 'mark' ? [{ w, at }] : []));
  const real = all.filter(({ w }) => !(w.kind === 'num' && w.article));
  if (!real.length) return all.length ? 1 : undefined;
  const [a, b] = real;
  if (real.length === 1) return a.w.kind === 'mark' ? a.w.alone : a.w.value;
  if (real.length > 2 || b.at !== a.at + 1 || b.w.kind !== 'num') return Number.NaN;
  if (a.w.kind === 'mark') return Number.isInteger(b.w.value) ? b.w.value + a.w.add : Number.NaN;
  return Number.isInteger(a.w.value) && b.w.raw.includes('/') && b.w.value < 1 ? a.w.value + b.w.value : Number.NaN;
}

function ownUnit(food: Food): Unit | 'each' {
  const one = food.measure[1];
  if (one.includes('palm')) return 'piece';
  return (['bowl', 'glass', 'slice', 'handful', 'block'] as const).find((u) => one.includes(u)) ?? 'each';
}

export const HOW_MUCH = 'How much? Enter the grams.';

/** Undefined when this measure does not suit the food, such as "2 dal" or "1 cup rice". */
function gramsOf(food: Food | LogFood, count: number, units: Unit[]): number | undefined {
  if (units.length > 1) return undefined;
  const [unit] = units;
  if (unit === 'g') return count;
  if (unit === 'kg') return count * 1000;
  // The log list has no portion weights, so only a weight is clear.
  if (!('grams' in food)) return undefined;
  if (unit === 'ml') return food.id === 'milk' ? count * 1.03 : undefined;
  const own = ownUnit(food);
  const single = own === 'each' || own === 'slice';
  if (unit ? unit === own || (unit === 'piece' && single) : single) return (count * food.grams) / food.measure[0];
  return undefined;
}

export type Count = { n: number; of: 'piece' | 'bowl' | 'plate' };

export type Entry = {
  /** The person's own words. */
  text: string;
  /** Empty when the person must choose. */
  id: string;
  grams?: number;
  /** The grams were typed as a weight, not worked out from a count or a bowl. */
  weighed?: boolean;
  /** How many, when that is clear and the weight is not: only the size is left to ask. */
  count?: Count;
  /** What to check. Empty when the food and amount are both clear. */
  notes: string[];
  /** Read as "no rice": never added. */
  out: boolean;
  /** Grams in one portion, when the person named a food and gave no amount at all. A start for them to check, not what they said. */
  portion?: number;
  /** For words that are not a food we have: the name to keep, and its grams only when they were typed as a weight. */
  own?: { name: string; grams?: number };
};

const foodOf = (id: string): Food | LogFood | undefined => foods.find((f) => f.id === id) ?? logFood(id);

const toTenth = (grams: number) => Math.round(grams * 10) / 10;

/** "100 g paneer" keeps its name and weight. A count such as "2 samosa" has no weight we know. */
function ownFrom(group: Word[], trusted: boolean): Entry['own'] {
  const name = group.flatMap((w) => (['food', 'unknown', 'raw', 'size'].includes(w.kind) ? [w.raw] : [])).join(' ');
  const units = [...new Set(group.flatMap((w) => (w.kind === 'unit' ? [w.unit] : [])))];
  const count = countOf(group);
  const grams = count !== undefined && trusted && units.length === 1 ? (units[0] === 'g' ? count : units[0] === 'kg' ? count * 1000 : undefined) : undefined;
  return validGrams(grams) ? { name, grams: toTenth(grams) } : { name };
}

function entryFrom(group: Word[], { trusted, negated, several, bare }: { trusted: boolean; negated: boolean; several: boolean; bare: boolean }): Entry {
  const text = group.map((w) => w.raw).join(' ');
  const unknown = group.filter((w) => w.kind === 'unknown').map((w) => w.raw);
  const named = group.find((w) => w.kind === 'food');
  const food = named?.kind === 'food' ? foodOf(named.id) : undefined;
  // "No rice" and "no paneer" are clear. "Dal without butter" is not a food to leave out.
  if (negated && !several && !(food && unknown.length)) return { text, id: food?.id ?? '', weighed: false, notes: [], out: true };

  const notes: string[] = [];
  if (negated) notes.push('We read a "no" or "without" here. Check which food it belongs to.');
  if (unknown.length) notes.push(`We do not know "${unknown.join(' ')}", so this may be a different dish. Choose the food yourself.`);
  else if (!food) notes.push('We did not find a food here. Choose it yourself.');

  const count = countOf(group);
  let grams: number | undefined;
  const units = [...new Set(group.flatMap((w) => (w.kind === 'unit' ? [w.unit] : [])))];
  const weighed = units.length === 1 && (units[0] === 'g' || units[0] === 'kg');
  if (food) {
    const raw = food.state === 'cooked' && group.some((w) => w.kind === 'raw');
    const typed = count === undefined || Number.isNaN(count) ? undefined : gramsOf(food, count, units);
    if (raw) notes.push('Weights here are after cooking. Enter the cooked grams.');
    else if (count === undefined) notes.push('grams' in food ? `How much? One portion is ${measureText(portion(food))}, about ${food.grams} g.` : HOW_MUCH);
    else if (typed === undefined || !trusted || group.some((w) => w.kind === 'size')) notes.push('The amount is not clear. Enter the grams.');
    else if (!validGrams(typed)) notes.push('Enter an amount from 1 to 1000 g.');
    else grams = toTenth(typed);
  }
  const [unit = 'piece'] = units;
  const counted = grams === undefined && trusted && !negated && units.length < 2 && count && !group.some((w) => w.kind === 'raw') && (unit === 'piece' || unit === 'bowl' || unit === 'plate') ? { count: { n: count, of: unit } } : {};
  if (unknown.length) return { text, id: '', ...counted, weighed, notes, out: false, ...(negated ? {} : { own: ownFrom(group, trusted) }) };
  const portionOnly = food && 'grams' in food && bare && !negated && !group.some((w) => w.kind === 'raw' || w.kind === 'size');
  return { text, id: food?.id ?? '', grams, weighed: weighed && grams !== undefined, ...counted, notes, out: false, ...(portionOnly ? { portion: food.grams } : {}) };
}

/** "2 roti palak paneer": a bare count can only be of the roti. A weight or a bowl could be for the whole meal, so it is asked for. */
const isRotiCount = (group: Word[]) => group.some((w) => w.kind === 'food' && w.id === 'roti') && group.every((w) => w.kind !== 'unit' && w.kind !== 'unknown') && isAmount(group.find((w) => w.kind !== 'fill')!);

const MEAL = /(^|\s)(khana|khaana|khane|thali|meal|food|lunch|dinner|tiffin|breakfast|nashta|खाना|थाली|नाश्ता)(\s|$)/i;
/** "Normal ghar ka khana" names a meal and no food in it, so there is nothing to estimate yet. */
export const onlyMeal = (text: string) => MEAL.test(text) && parseEntry(text, 'log').every((e) => !e.id && !e.out);

/** Reads a meal in English, Hindi or Hinglish. Every result still needs the person to confirm it. */
export function parseEntry(text: string, catalogue: Catalogue = 'plate'): Entry[] {
  return segmentsOf(read(text, catalogue)).map(joinDishes).flatMap((segment) => {
    const groups = groupsOf(segment);
    const several = segment.filter(isDish).length > 1;
    // "2 roti 1 bowl dal" is clear. "Roti 2 dal 1 bowl" and "1 bowl dal chawal" are not.
    const first = segment.find((w) => w.kind !== 'fill');
    const trusted = !several || (first !== undefined && isAmount(first) && groups.every((g) => g.some(isDish) && g.some(isAmount)));
    const negated = segment.some((w) => w.kind === 'no');
    // "Roti 2" is one food with its amount after it.
    return (several ? groups : [segment]).map((g) => entryFrom(g, { trusted: trusted || (catalogue === 'log' && !negated && isRotiCount(g)), negated, several, bare: !segment.some(isAmount) }));
  });
}

export type Dish = {
  name: string;
  rupees?: number;
  /** Set only when the whole name is one food we have. */
  id: string;
  /** Foods named in the dish, which can be only a part of it. */
  mentions: string[];
};

/** Reads menu text, one dish on a line. A price that could be two prices is left out. */
export function parseMenu(text: string): { dishes: Dish[]; skipped: number } {
  const dishes: Dish[] = [];
  let skipped = 0;
  for (const typed of text.split(/\r?\n/)) {
    const line = typed
      .trim()
      .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
      .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
      .replace(/^(\d+[.)]|[-*•])\s+/, '');
    if (!line) continue;
    const marked = [...line.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:\/-|rs\b|rupees\b)/gi)];
    const last = /(\d+(?:\.\d{1,2})?)\s*$/.exec(line);
    const match = marked.length === 1 ? marked[0] : !marked.length && line.match(/\d+(\.\d+)?/g)?.length === 1 ? last : null;
    const rest = match ? line.slice(match.index + match[0].length) : '';
    // "₹120/200" is a half and a full plate.
    const amount = match && !/^\s*[/-]+\s*(₹|rs\.?)?\s*\d/i.test(rest) ? Number(match[1] ?? match[2]) : undefined;
    const rupees = amount !== undefined && amount >= 1 && amount <= 5000 ? amount : undefined;
    const name = (rupees !== undefined && match ? `${line.slice(0, match.index)} ${rest}` : line).replace(/[\s./\-–|:]+$/, '').replace(/\s+/g, ' ').trim();
    const words = read(name, 'plate');
    const mentions = [...new Set(words.flatMap((w) => (w.kind === 'food' ? [w.id] : [])))];
    if (!name || (rupees === undefined && !mentions.length)) {
      skipped++;
      continue;
    }
    const plain = mentions.length === 1 && words.every((w) => w.kind === 'food' || w.kind === 'fill');
    dishes.push({ name, rupees, id: plain ? mentions[0] : '', mentions });
  }
  return { dishes, skipped };
}

export type Barcode = { ok: true; code: string } | { ok: false; error: string };

/** Checks an EAN-13, EAN-8 or UPC-A number. All become 13 digits, so one product has one code. */
export function readBarcode(text: string): Barcode {
  const digits = clean(text).replace(/[\s-]/g, '');
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(digits) || /^0+$/.test(digits)) return { ok: false, error: 'Enter all 8, 12 or 13 digits under the bars.' };
  const code = digits.padStart(13, '0');
  const sum = [...code].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0 ? { ok: true, code } : { ok: false, error: 'One digit looks wrong. Check the number under the bars.' };
}

/**
 * Dishes the photo model may name, by its English label, with foods we have that are often in them. Never the whole dish.
 * shortcut: only the labels already confirmed in the model; add more after the photo evaluation.
 */
export const photoDishes: Readonly<Record<string, readonly string[]>> = {
  'White rice': ['rice'],
  Rajma: ['rajma'],
  'Chana masala': ['chana'],
  // Made with black gram, which we do not have.
  'Dal makhani': [],
  'Dal bhat': ['dal', 'rice'],
};

/** Development limits, chosen on a small set of development photos. Not calibrated: the held-out photo evaluation sets the real ones. */
const CANDIDATES = 10;
const POSSIBLE = 0.05;
const STRONG = 0.5;

/** Up to three supported dishes, best first, or none when the model is confident of something else. Even the first can be a weak guess. */
export function photoSuggestions(results: readonly { label: string; score: number }[]): string[] {
  // The sort keeps the model's order for equal scores.
  const sorted = results.filter((r) => Number.isFinite(r.score) && r.score >= 0 && r.score <= 1).sort((a, b) => b.score - a.score);
  // A label seen twice counts once, with its best score.
  const top = sorted.filter((r, i) => sorted.findIndex((other) => other.label === r.label) === i).slice(0, CANDIDATES);
  const supported = (label: string) => Object.hasOwn(photoDishes, label);
  if (top.some((r) => r.score >= STRONG && !supported(r.label))) return [];
  return top
    .filter((r) => r.score >= POSSIBLE && supported(r.label))
    .slice(0, 3)
    .map((r) => r.label);
}
