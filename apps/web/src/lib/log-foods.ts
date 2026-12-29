// Foods for the meal log only. The planner cannot use them: they have no price, portion, diet or full ingredient list.
// Two kinds: UK reference rows, which have a CoFID `code`, and our own estimates for Indian paneer foods, which do not.
// UK source: Composition of Foods Integrated Dataset (CoFID) 2021, sheet 1.3, Public Health England, Open Government Licence v3.0.
// Values are for 100 g of food as eaten, and all are estimates. `state` says so where the food can also be weighed raw.
import { foods } from './nutrition-plate';

export const cofid = {
  url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid',
  licence: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
};

export type LogFood = {
  /** The dataset version and its food code. Saved in journals, so new values need a new id. */
  id: string;
  /** The CoFID food code. Missing for our own Indian estimates. */
  code?: string;
  /** How we worked out a dish. Missing for a food that is not a recipe. */
  recipe?: Recipe;
  name: string;
  /** What the person can type for it. Empty when it can only be picked. Only names for this exact food, never for a dish that has it. */
  words: string;
  state: 'ready' | 'cooked';
  /** Known allergens, or null for a recipe, where we do not know every ingredient. */
  allergens: readonly string[] | null;
  protein: number;
  fat: number;
  carbs: number;
  kcal: number;
};

type Values = Pick<LogFood, 'protein' | 'fat' | 'carbs' | 'kcal'>;
/** Raw grams of each ingredient, and the cooked weight we assume. Nobody has weighed these dishes. */
export type Recipe = { parts: readonly [name: string, grams: number, values: Values][]; cooked: number; note?: string };

const row = (code: string, name: string, words: string, [protein, fat, carbs, kcal]: [number, number, number, number], state: LogFood['state'] = 'cooked', allergens: LogFood['allergens'] = null): LogFood => ({
  id: `cofid-2021:${code}`,
  code,
  name,
  words,
  state,
  allergens,
  protein,
  fat,
  carbs,
  kcal,
});

/**
 * Full-fat paneer packs sold in India, for 100 g. Copied from retailer listings on 2026-12-26, so they are not lab results.
 * New labels need a new `fitsphere-` id, because saved meals look their values up.
 */
export const paneerPacks: readonly (Values & { name: string; url: string })[] = [
  { name: 'Mother Dairy Fresh, 200 g', protein: 18.5, fat: 25, carbs: 2.5, kcal: 309, url: 'https://bbnow.bigbasket.com/pd/296470/mother-dairy-paneer-fresh-200-g-pouch/' },
  { name: 'Milky Mist Premium Fresh, 200 g', protein: 16.1, fat: 22, carbs: 5.1, kcal: 283, url: 'https://www.bigbasket.com/pd/264679/milky-mist-paneer-premium-fresh-200-g-pouch/' },
  { name: 'Amul Fresh Malai, 1 kg', protein: 20, fat: 24, carbs: 4, kcal: 312, url: 'https://www.bigbasket.com/pd/40096749/amul-malai-fresh-paneer-1-kg/' },
];

const valuesFrom = (sum: (key: keyof Values) => number): Values => ({ protein: sum('protein'), fat: sum('fat'), carbs: sum('carbs'), kcal: sum('kcal') });
/** The simple mean of the packs. Not rounded here, only on the screen. */
const paneer = valuesFrom((key) => paneerPacks.reduce((sum, pack) => sum + pack[key], 0) / paneerPacks.length);
const oil: Values = { protein: 0, fat: 100, carbs: 0, kcal: 884 };
const usda = (id: string): Values => {
  const food = foods.find((f) => f.id === id)!;
  return valuesFrom((key) => food[key] ?? 0);
};

const estimate = (slug: string, name: string, words: string, values: Values, more: Pick<LogFood, 'state' | 'allergens' | 'recipe'>): LogFood => ({ id: `fitsphere-2026-12:${slug}`, name, words, ...values, ...more });
/** A recipe has null allergens: spices, gram flour, mustard or butter differ from kitchen to kitchen. */
const dish = (slug: string, name: string, words: string, recipe: Recipe) =>
  estimate(slug, name, words, valuesFrom((key) => recipe.parts.reduce((sum, [, grams, values]) => sum + values[key] * grams, 0) / recipe.cooked), { state: 'cooked', allergens: null, recipe });

/** Every pair of spellings: "~" in the pattern is a word from `first`, and "*" one from `second`. */
const spell = (pattern: string, first: string, second: string) => first.split(' ').flatMap((a) => second.split(' ').map((b) => pattern.replaceAll('~', a).replaceAll('*', b))).join(', ');
const PANEER = 'paneer panir panner';
const TIKKA = 'tikka tika';
/** Names that could be dry pieces or a gravy dish, so the person must say which. */
export const plainTikka = `${spell('~ *', PANEER, TIKKA)}, ${spell('~ *', 'पनीर', 'टिक्का टिका')}`;
export const isPlainTikka = (name = '') => plainTikka.split(', ').includes(name);
export const DRY_TIKKA = 'fitsphere-2026-12:dry-paneer-tikka';
/** Kept only for meals saved before the Indian estimate. New meals are not offered it. */
export const UK_PANEER = 'cofid-2021:12-495';

export const logFoods: readonly LogFood[] = [
  estimate('paneer', 'Paneer', `${PANEER.replaceAll(' ', ', ')}, पनीर`, paneer, { state: 'ready', allergens: ['Milk'] }),
  dish('paneer-bhurji', 'Paneer bhurji', `${spell('~ *, ~ ki *, homemade ~ *', PANEER, 'bhurji bhurjee bhurjii burji')}, ${spell('~ *, ~ की *', 'पनीर', 'भुर्जी भुरजी बुर्जी')}`, {
    parts: [['paneer', 100, paneer], ['onion', 40, usda('onion')], ['tomato', 60, usda('tomato')], ['oil', 10, oil]],
    cooked: 180,
  }),
  dish('palak-paneer', 'Palak paneer', `${spell('* ~, homemade * ~', PANEER, 'palak paalak')}, पालक पनीर`, {
    parts: [['paneer', 100, paneer], ['boiled spinach', 150, usda('spinach')], ['onion', 40, usda('onion')], ['tomato', 60, usda('tomato')], ['oil', 10, oil]],
    cooked: 320,
  }),
  dish('dry-paneer-tikka', 'Dry paneer tikka', `${['dry', 'sukha', 'sookha'].map((dry) => spell(`${dry} ~ *, ~ * ${dry}, ~ ${dry} *`, PANEER, TIKKA)).join(', ')}, ${spell('सूखा ~ *, ~ * सूखा', 'पनीर', 'टिक्का टिका')}`, {
    parts: [['paneer', 100, paneer], ['curd', 20, usda('curd')], ['oil', 5, oil]],
    cooked: 105,
    note: 'Count only the paneer pieces, not the onion or capsicum.',
  }),
  row('12-495', 'Plain paneer', '', [26, 24.5, 0.9, 328], 'ready', ['Milk']),
  row('11-1104', 'Plain homemade paratha', 'homemade paratha, homemade parantha, homemade parathas, homemade paranthas, paratha, parathas, parantha, paranthas, पराठा, पराठे, परांठा', [7.8, 14.4, 45.8, 333]),
  row('11-912', 'Mooli paratha', 'mooli paratha, mooli parantha, muli paratha, मूली पराठा', [5.9, 2.3, 33.8, 171]),
  row('11-973', 'Naan', 'naan, naans, नान', [7.8, 7.3, 50.2, 285]),
  row('11-910', 'Peshwari naan', 'peshwari naan, पेशावरी नान', [7.6, 7.9, 39.8, 251]),
  row('11-911', 'Puri', 'puri, puris, poori, pooris, पूरी, पूड़ी', [7.2, 22.3, 36.5, 366]),
  row('15-679', 'Aloo gobi', 'aloo gobi, aloo gobhi, alu gobi, आलू गोभी', [3.3, 6.8, 10.1, 106]),
  row('15-685', 'Bhindi sabzi', 'bhindi sabzi, bhindi ki sabzi, bhindi bhaji, okra bhaji, भिंडी सब्जी, भिंडी की सब्जी', [2.4, 6.4, 7.7, 97]),
  row('12-472', 'Vegetable pulao', 'veg pulao, vegetable pulao, veg pulav, veg pilau, vegetable pilau, वेज पुलाव', [3.3, 1.5, 22.6, 112]),
  row('19-454', 'Chicken biryani', 'chicken biryani, chicken biriyani, चिकन बिरयानी', [8.5, 7.4, 16.6, 163]),
  row('19-591', 'Lamb biryani', 'lamb biryani, lamb biriyani', [7.1, 9.2, 20.9, 195]),
  row('15-528', 'Khichdi with ghee', 'khichdi with ghee, ghee khichdi, khichadi with ghee, घी खिचड़ी', [4.8, 5.2, 27.3, 169]),
  row('15-305', 'Vegetable samosa', 'veg samosa, veg samosas, vegetable samosa, vegetable samosas, वेज समोसा', [5.1, 9.3, 30, 217]),
  row('15-653', 'Vegetable pakora', 'veg pakora, veg pakoras, vegetable pakora, vegetable pakoras, वेज पकोड़ा', [6.4, 14.7, 21.4, 238]),
  row('12-373', 'Sweet lassi', 'sweet lassi, meethi lassi, mithi lassi, मीठी लस्सी', [2.6, 0.9, 12.3, 65], 'ready'),
  row('15-669', 'Aloo baingan', 'aloo baingan, alu baingan, baingan aloo, आलू बैंगन', [1.8, 8.8, 13.4, 135]),
  row('15-671', 'Cabbage sabzi', 'cabbage sabzi, patta gobi sabzi, cabbage bhaji, पत्ता गोभी सब्जी', [2.8, 4.5, 6.8, 77]),
  row('15-678', 'Gobi sabzi', 'gobi sabzi, gobhi sabzi, cauliflower bhaji, गोभी सब्जी', [2.9, 20.1, 5.5, 211]),
  row('15-681', 'Mushroom sabzi', 'mushroom sabzi, mushroom bhaji, mushroom sabji, मशरूम सब्जी', [1.2, 16.6, 4.1, 168]),
  row('15-688', 'Aloo methi', 'aloo methi, alu methi, methi aloo, आलू मेथी', [3.7, 15.9, 18.8, 222]),
  row('15-690', 'Aloo pyaz', 'aloo pyaz, aloo pyaaz, aloo onion, आलू प्याज', [2.1, 10.1, 16.7, 162]),
  row('15-695', 'Aloo palak', 'aloo palak, palak aloo, alu palak, आलू पालक', [3.6, 14.1, 13.4, 192]),
  row('15-694', 'Palak sabzi', 'palak sabzi, palak bhaji, spinach bhaji, पालक सब्जी', [3.3, 6.9, 2.5, 83]),
  row('15-738', 'Lobia curry', 'lobia curry, lobia masala, lobiya curry, लोबिया करी', [8.1, 4.4, 18.4, 139]),
  row('15-739', 'Bombay potato', 'bombay potato, bombay potatoes, bombay aloo, बॉम्बे आलू', [1.8, 6.7, 13.8, 118]),
  row('15-641', 'Chana dal', 'chana dal, chana daal, chane ki dal, चना दाल, चने की दाल', [7.9, 6.1, 17.8, 152]),
  row('15-745', 'Aloo chana', 'aloo chana, aloo chole, chana aloo, आलू चना', [5.9, 5.4, 12.6, 119]),
  row('15-108', 'Punjabi chole', 'punjabi chole, punjabi chhole, punjabi chana masala, पंजाबी छोले', [5.6, 4.9, 12.4, 112]),
  row('19-565', 'Chicken korma', 'chicken korma, chicken qorma, चिकन कोरमा', [14.6, 5.1, 4.6, 127]),
  row('19-296', 'Chicken tikka masala', 'chicken tikka masala, chicken tika masala, चिकन टिक्का मसाला', [12.4, 9.8, 4.9, 156]),
  row('19-567', 'Chicken vindaloo', 'chicken vindaloo, chicken vindalu, चिकन विंदालू', [18.5, 12.5, 2.6, 192]),
  row('19-520', 'Chicken curry', 'chicken curry, chicken kari, चिकन करी', [12.1, 8.9, 5.4, 149]),
  row('15-750', 'Aloo egg curry', 'aloo egg curry, egg potato curry, aloo anda curry, आलू अंडा करी', [7.5, 9.3, 6.5, 138]),
  row('15-754', 'Egg curry', 'egg curry, anda curry, anda kari, अंडा करी', [5.3, 12.2, 4.7, 149]),
  row('15-762', 'Punjabi masoor dal', 'punjabi masoor dal, masoor dal, masoor daal, मसूर दाल', [7.2, 4.6, 19.3, 141]),
  row('15-490', 'Whole moong curry', 'whole moong curry, sabut moong curry, green gram curry, साबुत मूंग करी', [4.2, 2.8, 8.8, 74]),
  row('15-780', 'Toor dal', 'toor dal, arhar dal, tuvar dal, toor daal, तूर दाल, अरहर दाल', [4.6, 5.5, 13.5, 116]),
  row('15-781', 'Aloo matar', 'aloo matar, aloo mattar, matar aloo, आलू मटर', [2.7, 3.7, 13.0, 92]),
  row('15-146', 'Rajma curry', 'rajma curry, punjabi rajma, rajma masala, राजमा करी, राजमा मसाला', [4.7, 5.6, 10.1, 106]),
  row('15-529', 'Khichdi with oil', 'khichdi with oil, oil khichdi, khichadi with oil, तेल खिचड़ी', [4.8, 5.2, 27.0, 169]),
  row('15-827', 'Gobi pakora', 'gobi pakora, gobhi pakora, gobi pakoda, गोभी पकोड़ा', [9.2, 23.9, 18.2, 320]),
  row('15-828', 'Onion pakora', 'onion pakora, pyaz pakora, pyaaz pakoda, onion bhaji, प्याज पकोड़ा', [11.2, 14.7, 24.6, 270]),
  row('15-831', 'Aloo pakora', 'aloo pakora, aloo pakoda, potato pakora, आलू पकोड़ा', [9.2, 19.6, 28.4, 315]),
  row('15-832', 'Palak pakora', 'palak pakora, palak pakoda, spinach pakora, पालक पकोड़ा', [14.6, 22.2, 30.0, 360]),
  row('15-846', 'Mushroom pulao', 'mushroom pulao, mushroom pilau, mushroom pulav, मशरूम पुलाव', [2.5, 3.5, 23.9, 138]),
  row('17-832', 'Raita', 'raita, homemade raita, रायता', [4.4, 2.4, 5.8, 57]),
  row('15-629', 'Saag', 'saag, homemade saag, साग', [3.3, 8.8, 5.0, 111]),
];

/** What a new meal can choose. */
export const newLogFoods = logFoods.filter((f) => f.id !== UK_PANEER);

/** Example amounts for a person with no scale. They are round numbers, not measured servings, so the screen says "about" and the grams stay editable. */
export const sizes = [
  { name: 'Small', grams: 100 },
  { name: 'Regular', grams: 150 },
  { name: 'Large', grams: 200 },
] as const;
type Weights = readonly [small: number, regular: number, large: number];
/** Rough weights of one piece, ours and not measured. Only for foods people count. A regular roti is the planner's own. */
const PIECES: Record<string, [of: string, each: Weights]> = {
  roti: ['roti', [30, 40, 60]],
  'cofid-2021:11-1104': ['paratha', [60, 80, 120]],
  'cofid-2021:11-912': ['paratha', [80, 110, 150]],
  'cofid-2021:11-973': ['naan', [80, 120, 160]],
  'cofid-2021:11-910': ['naan', [80, 120, 160]],
  'cofid-2021:11-911': ['puri', [20, 30, 45]],
  'cofid-2021:15-305': ['samosa', [50, 80, 120]],
  ...Object.fromEntries(['15-653', '15-827', '15-828', '15-831', '15-832'].map((code) => [`cofid-2021:${code}`, ['pakora', [15, 25, 40]]])),
};
const DISHES: Record<'bowl' | 'plate', Weights> = { bowl: [100, 150, 200], plate: [200, 300, 400] };

/** The sizes to choose from when the person said how many. Null when we have no size for one of it. */
export function sizesFor(id: string, { n, of }: { n: number; of: 'piece' | 'bowl' | 'plate' }) {
  const [name, each] = of === 'piece' ? (PIECES[id] ?? []) : [of, DISHES[of]];
  if (!name || !each) return null;
  const options = each.map((one, i) => ({ name: sizes[i]!.name, each: one, grams: Math.round(one * n) })).filter((o) => o.grams >= 1 && o.grams <= 1000);
  return options.length ? { of: name, options } : null;
}
export const PANEER_ID = 'fitsphere-2026-12:paneer';
/** Paneer is sold by weight, so a part of a pack is a real weight once the person says which pack. */
export const packParts = [200, 500].flatMap((pack) => ([['¼', 'Quarter', 0.25], ['½', 'Half', 0.5], ['Whole', 'Whole', 1]] as const).map(([part, name, share]) => ({ pack, part, name, grams: pack * share })));

export const logFood = (id: string) => logFoods.find((f) => f.id === id);
