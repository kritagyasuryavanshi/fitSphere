import { describe, expect, it } from 'vitest';
import { HOW_MUCH, onlyMeal, parseEntry, parseMenu, photoDishes, photoSuggestions, readBarcode } from './food-entry';
import { UK_PANEER, isPlainTikka, logFood, logFoods, newLogFoods, packParts, sizes, sizesFor } from './log-foods';
import { foods } from './nutrition-plate';

const food = (id: string) => foods.find((f) => f.id === id)!;
/** Grams for a count of the food's own measure. */
const measures = (id: string, count: number) => Math.round(((count * food(id).grams) / food(id).measure[0]) * 10) / 10;
const clear = (text: string) => parseEntry(text).map((e) => [e.id, e.grams, e.notes.length]);

describe('parseEntry', () => {
  it('reads clear amounts in English, Hindi and Hinglish', () => {
    const cases: [string, [string, number][]][] = [
      ['2 roti, 1 bowl dal', [['roti', measures('roti', 2)], ['dal', 120]]],
      ['2 roti 1 katori dal', [['roti', measures('roti', 2)], ['dal', 120]]],
      ['do roti aur aadha katori chawal', [['roti', measures('roti', 2)], ['rice', 75]]],
      ['दो रोटी और डेढ़ कटोरी चावल', [['roti', measures('roti', 2)], ['rice', 225]]],
      ['२०० ग्राम चावल', [['rice', 200]]],
      ['200g rice', [['rice', 200]]],
      ['rice 200 g', [['rice', 200]]],
      ['62,5 g rice', [['rice', 62.5]]],
      ['0.25 kg brown rice', [['brown', 250]]],
      ['100 ml milk', [['milk', 103]]],
      ['a bowl of rice with an egg', [['rice', 150], ['egg', measures('egg', 1)]]],
      ['I ate half a banana', [['banana', measures('banana', 0.5)]]],
    ];
    for (const [text, want] of cases) expect(clear(text), text).toEqual(want.map(([id, grams]) => [id, grams, 0]));
  });
  it('reads fractions, worked out from a 150 g bowl of rice', () => {
    const cases: [string, number][] = [
      ['1/2', 75],
      ['½', 75],
      ['1½', 225],
      ['1 1/2', 225],
      ['one and a half', 225],
      ['1 & 1/2', 225],
      ['quarter', 37.5],
      ['3/4', 112.5],
      ['sava', 187.5],
      ['sava do', 337.5],
      ['साढ़े तीन', 525],
      ['paune do', 262.5],
      ['dhai', 375],
    ];
    for (const [amount, grams] of cases) expect(clear(`${amount} bowl rice`), amount).toEqual([['rice', grams, 0]]);
  });
  it('reads both spellings of a Hindi letter with a dot', () => {
    expect(clear('\u0921\u0947\u095d कटोरी चावल')).toEqual([['rice', 225, 0]]);
    expect(clear('\u0921\u0947\u0922\u093c कटोरी चावल')).toEqual([['rice', 225, 0]]);
  });
  it('asks when the amount is missing, odd or could mean two things', () => {
    for (const text of ['rice', 'katori dal', '2 dal', '1 cup rice', '1-2 bowl rice', '2 3 bowl rice', 'do teen katori chawal', '1,000 g rice', '1/0 bowl rice', '0 g rice', '-2 roti', '2 kg rice', '1 large banana', '50 g raw rice', '100 ml rice', '10 almonds', '2 roti 100 g']) {
      for (const e of parseEntry(text)) {
        expect(e.grams, text).toBeUndefined();
        expect(e.notes.length, text).toBeGreaterThan(0);
        expect(e.out, text).toBe(false);
      }
      expect(parseEntry(text).length, text).toBeGreaterThan(0);
    }
  });
  it('does not trust amounts it cannot tie to one food', () => {
    for (const text of ['roti 2 dal 1 bowl', '1 bowl dal chawal', 'dal chawal']) {
      const entries = parseEntry(text);
      expect(entries.every((e) => e.grams === undefined && e.notes.length > 0), text).toBe(true);
    }
    expect(parseEntry('dal chawal').map((e) => e.id)).toEqual(['dal', 'rice']);
  });
  it('never turns a mixed or unknown dish into one plain food', () => {
    for (const text of ['1 bowl dal makhani', '1 bowl fried rice', '2 butter roti', '1 glass almond milk', '1 bowl chana dal', '2 bajra roti', '1 plate biryani', '100 g peanut butter']) {
      const entries = parseEntry(text);
      expect(entries, text).toHaveLength(1);
      expect([entries[0].id, entries[0].grams], text).toEqual(['', undefined]);
      expect(entries[0].notes.length, text).toBeGreaterThan(0);
    }
  });
  it('never adds a food after a no', () => {
    for (const text of ['no rice', 'without rice', 'bina chawal', 'chawal nahi', 'चावल नहीं', 'बिना चावल', 'I do not eat rice', 'no 2 bowl rice']) {
      expect(parseEntry(text).map((e) => [e.id, e.out, e.grams]), text).toEqual([['rice', true, undefined]]);
    }
    expect(parseEntry('no rice and 2 roti').map((e) => [e.id, e.out])).toEqual([['rice', true], ['roti', false]]);
    for (const text of ['2 roti without rice', '2 roti nahi 3 roti', '1 bowl dal without butter', 'no rice or dal']) {
      expect(parseEntry(text).every((e) => !e.out && e.notes.length > 0), text).toBe(true);
    }
  });
  it('reads a count, a food with no amount, and a food the planner does not have', () => {
    const [roti, dal, paneer, ...rest] = parseEntry('2 roti, dal, 100g paneer');
    expect(rest).toEqual([]);
    expect(roti).toMatchObject({ id: 'roti', grams: measures('roti', 2), notes: [] });
    expect(dal).toMatchObject({ id: 'dal', grams: undefined, portion: 120 });
    expect(paneer).toMatchObject({ id: '', own: { name: 'paneer', grams: 100 } });
    expect(paneer.grams).toBeUndefined();
  });
  it('offers a portion only when no amount was given at all', () => {
    expect(parseEntry('dal chawal').map((e) => e.portion)).toEqual([120, 150]);
    for (const text of ['1 bowl dal chawal', '2 dal', 'katori dal', 'raw rice', 'large banana', 'roti without rice', '2 roti']) expect(parseEntry(text).every((e) => e.portion === undefined), text).toBe(true);
  });
  it('keeps the name of an unknown food, and its grams only when typed as a weight', () => {
    const own = (text: string) => parseEntry(text).map((e) => e.own);
    expect(own('1 bowl dal makhani')).toEqual([{ name: 'dal makhani' }]);
    expect(own('2 samosa')).toEqual([{ name: 'samosa' }]);
    expect(own('0.2 kg paneer')).toEqual([{ name: 'paneer', grams: 200 }]);
    expect(own('5 kg paneer')).toEqual([{ name: 'paneer' }]);
    expect(own('2 roti')).toEqual([undefined]);
    expect(own('1 bowl dal without butter')).toEqual([undefined]);
  });
  it('finds nothing in blank text', () => {
    for (const text of ['', '  \n , ', 'I ate']) expect(parseEntry(text)).toEqual([]);
  });
  it('knows every food by a name', () => {
    const names = new Set(foods.map((f) => parseEntry(`100 g ${f.id === 'brown' ? 'brown rice' : f.id}`)[0]).map((e) => e.id));
    expect(names.size).toBe(foods.length);
    expect(names.has('')).toBe(false);
  });
});

describe('parseEntry for the meal log', () => {
  const log = (text: string) => parseEntry(text, 'log');
  const PANEER = 'fitsphere-2026-12:paneer';
  const [BHURJI, PALAK, TIKKA] = ['paneer-bhurji', 'palak-paneer', 'dry-paneer-tikka'].map((slug) => `fitsphere-2026-12:${slug}`);
  it('reads the example on the page', () => {
    expect(log('2 roti, dal, 100g paneer')).toMatchObject([
      { id: 'roti', grams: 80, notes: [] },
      { id: 'dal', portion: 120 },
      { id: PANEER, grams: 100, notes: [] },
    ]);
  });
  it('reads paneer in each spelling, with Hindi digits and decimals', () => {
    const cases: [string, number][] = [
      ['100 g paneer', 100],
      ['paneer 150 g', 150],
      ['150g plain panir', 150],
      ['१५० ग्राम पनीर', 150],
      ['पनीर १०० ग्राम', 100],
      ['0.2 kg paneer', 200],
      ['62,5 g paneer', 62.5],
      ['raw paneer 100 g', 100],
    ];
    for (const [text, grams] of cases) expect(log(text), text).toMatchObject([{ id: PANEER, grams, notes: [] }]);
    expect(log('100 g paneer 2 roti').map((e) => [e.id, e.grams])).toEqual([[PANEER, 100], ['roti', 80]]);
  });
  it('finds each reference food by a name', () => {
    const cases: [string, string][] = [
      ['paratha', '11-1104'],
      ['mooli paratha', '11-912'],
      ['naan', '11-973'],
      ['peshwari naan', '11-910'],
      ['poori', '11-911'],
      ['aloo gobi', '15-679'],
      ['bhindi ki sabzi', '15-685'],
      ['veg pulao', '12-472'],
      ['veg samosa', '15-305'],
      ['veg pakora', '15-653'],
      ['sweet lassi', '12-373'],
      ['chicken biryani', '19-454'],
      ['lamb biryani', '19-591'],
      ['khichdi with ghee', '15-528'],
    ];
    for (const [text, code] of cases) expect(log(`120 g ${text}`), text).toMatchObject([{ id: `cofid-2021:${code}`, grams: 120, notes: [] }]);
    expect(logFoods.filter((f) => f.code)).toHaveLength(47);
    expect(logFoods.filter((f) => !f.code).map((f) => f.id)).toEqual([PANEER, BHURJI, PALAK, TIKKA]);
    // The UK paneer row is for old meals and the list. Typed paneer is the Indian estimate.
    for (const food of logFoods.filter((f) => f.id !== UK_PANEER)) {
      for (const alias of [food.name, ...food.words.split(', ')]) {
        expect(log('100 g ' + alias), alias).toMatchObject([{ id: food.id, grams: 100, notes: [] }]);
      }
    }
    expect(log('100 g homemade paratha, 150 g paneer').map((e) => e.id)).toEqual(['cofid-2021:11-1104', PANEER]);
    expect(log('१०० ग्राम चना दाल')[0].id).toBe('cofid-2021:15-641');
    expect(parseEntry('100 g chana dal')[0].id).toBe('');
  });
  it('keeps a mixed or different dish as one unknown food', () => {
    const dishes = ['saag paneer', 'साग पनीर', 'matar paneer', 'low-fat paneer', 'paneer (low fat)', 'low fat palak paneer', 'paneer bhurji low fat', 'paneer butter masala', 'kadai paneer', 'palak malai paneer', 'bhurji', 'egg bhurji', 'paneer bhurji gravy', 'paneer bhurji sandwich', 'tofu palak paneer', 'paneer tikka', 'paneer tikka masala', 'dry paneer tikka masala', 'dry paneer tikka gravy', 'पनीर टिक्का मसाला', 'chicken tikka', 'paneer tikka roll', 'palak paneer paratha', 'paneer paratha', 'homemade aloo paratha', 'aloo paratha', 'aloo gobi paratha', 'butter naan', 'aloo puri', 'pani puri', 'egg biryani', 'samosa', 'lassi', 'khichdi', 'dal makhani', 'tofu paneer'];
    for (const dish of dishes) {
      const entries = log(`100 g ${dish}`);
      expect(entries, dish).toHaveLength(1);
      expect([entries[0].id, entries[0].grams, entries[0].own?.grams], dish).toEqual(['', undefined, 100]);
      expect(log(dish).map((e) => e.id), dish).toEqual(['']);
    }
  });
  it('reads the three paneer dishes in English, Hinglish and Hindi', () => {
    const cases: [string, string[]][] = [
      [BHURJI, ['paneer bhurji', 'paneer bhurjee', 'panir burji', 'paneer ki bhurji', 'homemade paneer bhurji', 'पनीर भुर्जी', 'पनीर की भुर्जी']],
      [PALAK, ['palak paneer', 'palak-paneer', 'Paalak Panir', 'homemade palak paneer', 'पालक पनीर']],
      [TIKKA, ['dry paneer tikka', 'paneer tikka dry', 'paneer tikka (dry)', 'sukha paneer tikka', 'sookha paneer tikka', 'सूखा पनीर टिक्का']],
    ];
    for (const [id, dishes] of cases)
      for (const dish of dishes)
        for (const [text, grams] of [[`100 g ${dish}`, 100], [`150g ${dish}`, 150], [`${dish} 200 g`, 200], [`१५० ग्राम ${dish}`, 150]] as const) expect(log(text), text).toMatchObject([{ id, grams, notes: [] }]);
  });
  it('keeps roti and rice beside a paneer dish as foods of their own', () => {
    for (const text of ['2 roti palak paneer', 'palak paneer roti']) expect(log(text).map((e) => e.id).sort(), text).toEqual([PALAK, 'roti'].sort());
    expect(log('rice paneer bhurji').map((e) => e.id)).toEqual(['rice', BHURJI]);
    expect(log('150g paneer bhurji, 2 roti').map((e) => [e.id, e.grams])).toEqual([[BHURJI, 150], ['roti', 80]]);
    expect(log('2 roti 200 g palak paneer').map((e) => [e.id, e.grams])).toEqual([['roti', 80], [PALAK, 200]]);
  });
  it('keeps a count of roti when only the dish beside it has no amount', () => {
    const cases: [string, [string, number | undefined][]][] = [
      ['2 roti palak paneer', [['roti', 80], [PALAK, undefined]]],
      ['2 roti paneer bhurji', [['roti', 80], [BHURJI, undefined]]],
      ['do roti palak paneer', [['roti', 80], [PALAK, undefined]]],
      ['दो रोटी पनीर भुर्जी', [['roti', 80], [BHURJI, undefined]]],
      ['1.5 roti palak paneer', [['roti', 60], [PALAK, undefined]]],
      ['2 roti dal chawal', [['roti', 80], ['dal', undefined], ['rice', undefined]]],
      ['2 roti 150g palak paneer rice', [['roti', 80], [PALAK, undefined], ['rice', undefined]]],
    ];
    for (const [text, want] of cases) expect(log(text).map((e) => [e.id, e.grams]), text).toEqual(want);
    // The dish is asked for, and gets no portion of its own.
    expect(log('2 large roti palak paneer').map((e) => [e.id, e.grams])).toEqual([['roti', undefined], [PALAK, undefined]]);
    expect(log('2 roti palak paneer')[1]).toEqual({ text: 'palak paneer', id: PALAK, grams: undefined, weighed: false, notes: [HOW_MUCH], out: false });
  });
  it('asks when an amount could belong to more than one food', () => {
    for (const text of ['100g roti palak paneer', '150g palak paneer rice', '1 bowl dal chawal', 'roti 2 palak paneer', '2 roti palak paneer nahi', '2 egg roti', '1-2 roti palak paneer']) {
      const entries = log(text);
      expect(entries.length, text).toBeGreaterThan(1);
      expect(entries.every((e) => e.grams === undefined && e.notes.length > 0), text).toBe(true);
    }
  });
  it('keeps roti and rice beside a tikka, and still asks about the tikka', () => {
    expect(log('2 roti paneer tikka').map((e) => [e.id, e.grams, e.own])).toEqual([['roti', 80, undefined], ['', undefined, { name: 'paneer tikka' }]]);
    expect(log('2 roti 150g paneer tikka').map((e) => [e.id, e.grams, e.own])).toEqual([['roti', 80, undefined], ['', undefined, { name: 'paneer tikka', grams: 150 }]]);
    for (const text of ['paneer tikka paratha', 'tofu paneer tikka', '2 roti paneer tikka masala']) expect(log(text).map((e) => e.id), text).toEqual(['']);
  });
  it('says which grams the person gave as a weight', () => {
    expect(log('62,5 g paneer, 0.2 kg rice, 2 roti, 1 bowl dal').map((e) => e.weighed)).toEqual([true, true, false, false]);
  });
  it('offers one paneer for new meals, and keeps the UK row for old ones', () => {
    expect(newLogFoods.filter((f) => /^(plain )?paneer$/i.test(f.name)).map((f) => f.id)).toEqual([PANEER]);
    expect(newLogFoods).toHaveLength(logFoods.length - 1);
    expect(logFood(UK_PANEER)).toMatchObject({ protein: 26, kcal: 328 });
  });
  it('works out the parts of a pack, and three example sizes', () => {
    expect(packParts.map((p) => [p.pack, p.part, p.grams])).toEqual([[200, '¼', 50], [200, '½', 100], [200, 'Whole', 200], [500, '¼', 125], [500, '½', 250], [500, 'Whole', 500]]);
    expect(sizes.map((s) => s.grams)).toEqual([100, 150, 200]);
  });
  it('knows when a tikka could be dry or in gravy', () => {
    for (const text of ['paneer tikka', '150 g Paneer Tikka', 'panir tikka', 'पनीर टिक्का']) expect(isPlainTikka(log(text)[0].own?.name), text).toBe(true);
    for (const text of ['paneer tikka masala', 'dry paneer tikka', 'chicken tikka', 'paneer', 'low fat paneer tikka']) expect(isPlainTikka(log(text)[0].own?.name), text).toBe(false);
  });
  it('never guesses the weight of a portion', () => {
    for (const text of ['paneer', '2 paneer bhurji', '1 katori palak paneer', 'dry paneer tikka', '2 naan', '1 bowl aloo gobi', '1 glass sweet lassi', '200 ml sweet lassi', '2 veg samosa', '100 g raw paratha', '2 kg paneer']) {
      const [entry] = log(text);
      expect(logFood(entry.id), text).toBeDefined();
      expect([entry.grams, entry.portion], text).toEqual([undefined, undefined]);
      expect(entry.notes.length, text).toBeGreaterThan(0);
    }
  });
  it('leaves out paneer after a no', () => {
    for (const text of ['no paneer', 'bina paneer', 'no palak paneer', 'no paneer tikka']) expect(log(text).map((e) => e.out), text).toEqual([true]);
  });
  it('does not change what the planner reads', () => {
    expect(parseEntry('2 roti dal').map((e) => [e.id, e.grams])).toEqual([['roti', undefined], ['dal', undefined]]);
    for (const text of ['100 g paneer', '100 g palak paneer', '100 g paneer bhurji', '100 g dry paneer tikka', '100 g naan', '100 g veg samosa']) expect(parseEntry(text)[0].id, text).toBe('');
    expect(parseEntry('aloo gobi').map((e) => e.id)).toEqual(['potato', 'gobi']);
  });
});

describe('parseMenu', () => {
  it('reads dishes and prices, and keeps mixed dishes unknown', () => {
    const { dishes, skipped } = parseMenu('MAIN COURSE\n1. Steamed Rice ₹90\nDal Makhani ..... 220\nPlain roti Rs. 15/-\nCurd rice 1,200');
    expect(skipped).toBe(1);
    expect(dishes).toEqual([
      { name: 'Steamed Rice', rupees: 90, id: 'rice', mentions: ['rice'] },
      { name: 'Dal Makhani', rupees: 220, id: '', mentions: ['dal'] },
      { name: 'Plain roti', rupees: 15, id: 'roti', mentions: ['roti'] },
      { name: 'Curd rice', rupees: 1200, id: '', mentions: ['curd', 'rice'] },
    ]);
  });
  it('gives no price when there could be two', () => {
    for (const line of ['Rice 90 / 150', 'Rice ₹90/150', 'Rice ₹90 ₹150', 'Rice half 90 full 150', 'Rice']) expect(parseMenu(line).dishes.map((d) => d.rupees), line).toEqual([undefined]);
  });
});

describe('readBarcode', () => {
  it('accepts correct EAN-13, EAN-8 and UPC-A numbers', () => {
    expect(readBarcode('4006381333931')).toEqual({ ok: true, code: '4006381333931' });
    expect(readBarcode('9638 5074')).toEqual({ ok: true, code: '0000096385074' });
    expect(readBarcode('036000291452')).toEqual(readBarcode('0036000291452'));
    expect(readBarcode('036000291452').ok).toBe(true);
  });
  it('refuses any single wrong digit, a wrong length and other text', () => {
    const good = '4006381333931';
    for (let i = 0; i < good.length; i++)
      for (let d = 0; d < 10; d++) {
        if (String(d) === good[i]) continue;
        expect(readBarcode(good.slice(0, i) + d + good.slice(i + 1)).ok).toBe(false);
      }
    for (const text of ['', '123', '40063813339310', '00000000', 'abcdefgh', '400638133393x']) expect(readBarcode(text).ok, text).toBe(false);
  });
});

describe('photoSuggestions', () => {
  it('names up to three supported dishes, best first', () => {
    expect(photoSuggestions([{ label: 'Dal bhat', score: 0.2 }, { label: 'Rajma', score: 0.6 }, { label: 'Pizza', score: 0.1 }])).toEqual(['Rajma', 'Dal bhat']);
  });
  it('gives a weak guess from 0.05, and nothing below it', () => {
    expect(photoSuggestions([])).toEqual([]);
    expect(photoSuggestions([{ label: 'Rajma', score: 0.05 }])).toEqual(['Rajma']);
    expect(photoSuggestions([{ label: 'Rajma', score: 0.049 }])).toEqual([]);
    expect(photoSuggestions([{ label: 'Chili con carne', score: 0.17 }, { label: 'Chana masala', score: 0.08 }])).toEqual(['Chana masala']);
  });
  it('gives nothing when something else scores 0.5 or more', () => {
    const with_ = (score: number) => photoSuggestions([{ label: 'Rajma', score: 0.4 }, { label: 'Oxtail soup', score }]);
    expect(with_(0.49)).toEqual(['Rajma']);
    expect(with_(0.5)).toEqual([]);
    expect(photoSuggestions([{ label: '__background__', score: 0.7 }, { label: 'Rajma', score: 0.3 }])).toEqual([]);
    expect(photoSuggestions([{ label: '', score: 0.7 }, { label: 'Rajma', score: 0.3 }])).toEqual([]);
    expect(photoSuggestions([{ label: 'constructor', score: 0.4 }])).toEqual([]);
  });
  it('looks at the ten best labels and names three at most', () => {
    const others = (count: number) => Array.from({ length: count }, (_, i) => ({ label: `Other ${i}`, score: 0.08 }));
    expect(photoSuggestions([{ label: 'Rajma', score: 0.06 }, ...others(9)])).toEqual(['Rajma']);
    expect(photoSuggestions([{ label: 'Rajma', score: 0.06 }, ...others(10)])).toEqual([]);
    expect(photoSuggestions(Object.keys(photoDishes).map((label) => ({ label, score: 0.1 })))).toHaveLength(3);
  });
  it('keeps the given order for equal scores, and names a repeated label once', () => {
    expect(photoSuggestions([{ label: 'Rajma', score: 0.2 }, { label: 'Dal bhat', score: 0.2 }])).toEqual(['Rajma', 'Dal bhat']);
    expect(photoSuggestions([{ label: 'Dal bhat', score: 0.2 }, { label: 'Rajma', score: 0.2 }])).toEqual(['Dal bhat', 'Rajma']);
    expect(photoSuggestions([{ label: 'Rajma', score: 0.1 }, { label: 'Dal bhat', score: 0.2 }, { label: 'Rajma', score: 0.3 }])).toEqual(['Rajma', 'Dal bhat']);
  });
  it('ignores scores that are not from 0 to 1, and does not change its input', () => {
    for (const score of [Number.NaN, Number.POSITIVE_INFINITY, -0.1, 1.1]) expect(photoSuggestions([{ label: 'Rajma', score }, { label: 'Dal bhat', score: 0.2 }]), String(score)).toEqual(['Dal bhat']);
    const input = Object.freeze([{ label: 'Dal bhat', score: 0.1 }, { label: 'Rajma', score: 0.2 }]);
    expect(photoSuggestions(input)).toEqual(['Rajma', 'Dal bhat']);
  });
  it('points only to foods we have', () => {
    for (const ids of Object.values(photoDishes)) for (const id of ids) expect(food(id), id).toBeDefined();
  });
});

describe('a dish beside roti, with a size or a weight after it', () => {
  const read = (text: string) => parseEntry(text, 'log').map((e) => ({ id: e.id.split(':').at(-1), grams: e.grams }));

  it('gives the weight at the end to the dish it follows', () => {
    expect(read('2 roti paneer bhurji 150g')).toEqual([{ id: 'roti', grams: 80 }, { id: 'paneer-bhurji', grams: 150 }]);
    expect(read('2 roti palak paneer 200 g')).toEqual([{ id: 'roti', grams: 80 }, { id: 'palak-paneer', grams: 200 }]);
  });

  it('still asks when the weight could belong to more than one food', () => {
    expect(read('palak paneer roti 150g').some((e) => e.grams === 150)).toBe(false);
    expect(read('roti 2 dal 1 bowl').every((e) => e.grams === undefined)).toBe(true);
  });

  it('keeps both foods apart after a size, and asks how much the large ones weigh', () => {
    expect(read('2 large roti palak paneer')).toEqual([{ id: 'roti', grams: undefined }, { id: 'palak-paneer', grams: undefined }]);
  });
});

describe('pieces, bowls and plates in the meal log', () => {
  const count = (text: string) => parseEntry(text, 'log')[0]!.count;

  it('keeps the number, so only the size is asked', () => {
    expect(count('2 paratha')).toEqual({ n: 2, of: 'piece' });
    expect(count('do katori palak paneer')).toEqual({ n: 2, of: 'bowl' });
    expect(count('1 plate chicken biryani')).toEqual({ n: 1, of: 'plate' });
    expect(count('2 large roti')).toEqual({ n: 2, of: 'piece' });
    expect(count('1 katori kadhi')).toEqual({ n: 1, of: 'bowl' });
  });

  it('keeps no number it is not sure of, and none when the weight is known', () => {
    for (const text of ['paratha', '2 roti', '100 g naan', '1-2 paratha', '1 cup lassi', 'no paratha', '1 plate dal chawal', '0 paratha']) expect(count(text), text).toBeUndefined();
  });

  it('offers a size for each piece, and grams for all of them', () => {
    const paratha = logFoods.find((f) => f.name === 'Plain homemade paratha')!.id;
    expect(sizesFor(paratha, { n: 2, of: 'piece' })).toEqual({ of: 'paratha', options: [{ name: 'Small', each: 60, grams: 120 }, { name: 'Regular', each: 80, grams: 160 }, { name: 'Large', each: 120, grams: 240 }] });
    expect(sizesFor('roti', { n: 1.5, of: 'piece' })?.options.map((o) => o.grams)).toEqual([45, 60, 90]);
    expect(sizesFor('own', { n: 1, of: 'bowl' })?.options.map((o) => o.grams)).toEqual([100, 150, 200]);
  });

  it('has no piece for a gravy, and nothing over what a meal can hold', () => {
    const palak = logFoods.find((f) => f.name === 'Palak paneer')!.id;
    expect(sizesFor(palak, { n: 2, of: 'piece' })).toBeNull();
    expect(sizesFor('own', { n: 9, of: 'plate' })).toBeNull();
    expect(sizesFor('own', { n: 4, of: 'plate' })?.options.map((o) => o.name)).toEqual(['Small']);
  });

  it('knows when only a whole meal was named', () => {
    for (const text of ['Normal ghar ka khana', 'lunch', 'veg thali', 'घर का खाना', 'mess food']) expect(onlyMeal(text), text).toBe(true);
    for (const text of ['2 roti', 'thali with dal and roti', 'paneer', 'samosa', '']) expect(onlyMeal(text), text).toBe(false);
  });
});
