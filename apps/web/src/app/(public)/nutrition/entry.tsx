'use client';

import { Button } from '@fitsphere/ui';
import dynamic from 'next/dynamic';
import { useEffect, useId, useRef, useState } from 'react';
import { parseEntry, parseMenu, photoDishes, type Entry } from '@/lib/food-entry';
import { parseDecimal } from '@/lib/nutrition';
import { fits, foods, isExcluded, measureText, portion, validGrams, type Filters } from '@/lib/nutrition-plate';
import { BarcodeEntry, type Matches } from './barcode';
import { FoodOptions, Select, hint, panel } from './parts';

// Off in every production build until the photo evaluation passes (docs/plans/nutrition-four-phases.md, phase 3).
const PhotoSuggest = process.env.NODE_ENV === 'production' ? null : dynamic(() => import('./photo').then((m) => m.PhotoSuggest), { ssr: false });

type Method = 'text' | 'menu' | 'barcode' | 'photo';
const methods: Partial<Record<Method, string>> = { text: 'Type or dictate', menu: 'Restaurant menu', barcode: 'Barcode', ...(PhotoSuggest ? { photo: 'Photo (test)' } : {}) };

/** `check` stays on until the person has looked at an unclear food. Menu dishes always wait for a choice. */
type Row = Omit<Entry, 'grams'> & { key: number; gramsText: string; check: boolean; rupees?: number; mentions?: string[] };
export type Added = { id: string; grams: number; rupees?: number };

const gramsIn = (row: Row) => parseDecimal(row.gramsText);

/** Reads food in a few ways into one list to check. Nothing reaches the plate until the person presses Add. */
export function FoodEntry({ active, filters, onAdd }: { active: boolean; filters: Filters; onAdd: (added: Added[]) => void }) {
  const [method, setMethod] = useState<Method>('text');
  const [text, setText] = useState('');
  const [menu, setMenu] = useState('');
  const [barcode, setBarcode] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [matches, setMatches] = useState<Matches>({});
  const [notice, setNotice] = useState('');
  const textId = useId();
  const nextKey = useRef(0);
  // Counts readings and removals, so focus moves to the list and is not lost.
  const [moved, setMoved] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moved) heading.current?.focus();
  }, [moved]);

  const usable = foods.filter((f) => fits(f, filters));
  const usableIds = usable.map((f) => f.id);
  const canAdd = (row: Row) => !row.out && usableIds.includes(row.id) && validGrams(gramsIn(row));
  const ready = rows.filter((row) => canAdd(row) && !row.check);
  const waiting = rows.filter((row) => !row.out).length - ready.length;

  const show = (list: Omit<Row, 'key'>[], message: string, keep = false) => {
    const fresh = list.map((row) => ({ ...row, key: nextKey.current++ }));
    setRows(keep ? [...rows, ...fresh] : fresh);
    setNotice(message);
    setMoved((n) => n + 1);
  };
  const edit = (key: number, patch: Partial<Row>) => setRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  function readText() {
    const found = parseEntry(text);
    show(
      found.map(({ grams, ...entry }) => ({ ...entry, gramsText: grams === undefined ? '' : String(grams), check: entry.notes.length > 0 })),
      found.length ? '' : 'We found no food. Try "2 roti, 1 bowl dal".',
    );
  }

  function readMenu() {
    const { dishes, skipped } = parseMenu(menu);
    show(
      dishes.map(({ name, rupees, id, mentions }) => ({
        text: name,
        id,
        gramsText: '',
        out: false,
        check: true,
        rupees: id ? rupees : undefined,
        mentions,
        notes: [
          rupees === undefined ? 'We could not read one price.' : `₹${rupees}${rupees > filters.budget ? ', over your amount for this meal' : ''}.`,
          id ? 'Enter the grams you expect. Adding it uses the menu price.' : 'We do not know what is in this dish. Ask first. You can then choose one food from it, but the rest is not counted.',
        ],
      })),
      dishes.length ? (skipped ? `Lines with no dish or price that we could read: ${skipped}.` : '') : 'We found no dish. Put each dish on its own line, with its price.',
    );
  }

  const addOne = (source: string, id: string, note: string) => ({ text: source, id, gramsText: '', notes: [note], check: true, out: false });

  function onMatch(code: string, id: string) {
    setMatches({ ...matches, [code]: id });
    show([addOne(`Barcode ${code}`, id, 'Enter the grams you will eat. Check the label for ingredients and allergens, because we cannot.')], '', true);
  }

  function onDish(dish: string) {
    const likely = photoDishes[dish] ?? [];
    const note = 'A photo cannot show the full dish, its oil, its allergens or its weight. Check the food and enter the grams. Add other ingredients yourself.';
    show((likely.length ? likely : ['']).map((id) => addOne(`Photo: ${dish}`, id, note)), '', true);
  }

  function add(list: Row[]) {
    if (!list.length) return;
    onAdd(list.map((row) => ({ id: row.id, grams: gramsIn(row)!, rupees: row.rupees })));
    const keys = list.map((row) => row.key);
    setRows(rows.filter((row) => !keys.includes(row.key)));
    setNotice('Added to your plate.');
  }

  const isMenu = method === 'menu';
  return (
    <section aria-label="Type or scan food" className="flex flex-col gap-5">
      <div className={`${panel} flex flex-col gap-4`}>
        <div role="group" aria-label="How to enter food" className="flex flex-wrap gap-2">
          {(Object.keys(methods) as Method[]).map((value) => (
            <Button key={value} size="small" variant={method === value ? 'ink' : 'light'} aria-pressed={method === value} onClick={() => setMethod(value)}>
              {methods[value]}
            </Button>
          ))}
        </div>

        {method === 'text' || isMenu ? (
          <form
            className="flex flex-col items-start gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (isMenu) readMenu();
              else readText();
            }}
          >
            <label htmlFor={textId} className="text-[15px] font-medium">
              {isMenu ? 'Menu text' : 'What is in your meal?'}
            </label>
            {/* Browser spell check can send text to a server, so it is off. */}
            <textarea
              id={textId}
              rows={isMenu ? 6 : 3}
              maxLength={isMenu ? 4000 : 1000}
              spellCheck={false}
              autoComplete="off"
              aria-describedby={`${textId}-hint`}
              placeholder={isMenu ? 'Plain rice ₹90\nDal makhani ₹220' : '2 roti, aadha katori dal aur 100 g dahi'}
              value={isMenu ? menu : text}
              onChange={(e) => (isMenu ? setMenu : setText)(e.target.value)}
              className="box-border w-full rounded-xl border border-line-strong bg-paper px-3.5 py-3 text-[16px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            />
            <p id={`${textId}-hint`} className={hint}>
              {isMenu
                ? 'Type or paste one dish on each line, with its price. Ask the restaurant about ingredients and allergens: we cannot check them.'
                : 'English, Hindi or Hinglish. To speak, use the microphone on your phone keyboard. Your phone may send that speech to its keyboard provider. FitSphere gets no audio and does not send your text.'}
            </p>
            <Button type="submit" size="small" variant="ink">
              {isMenu ? 'Read the menu' : 'Read my meal'}
            </Button>
          </form>
        ) : null}
        {/* Removed while another tab is open, which turns off the camera and the photo worker. */}
        {method === 'barcode' && active ? <BarcodeEntry text={barcode} onText={setBarcode} matches={matches} list={usable} onMatch={onMatch} /> : null}
        {method === 'photo' && active && PhotoSuggest ?<PhotoSuggest onPick={onDish} /> : null}
      </div>

      {moved ? (
        <section aria-labelledby="check-food" className={`${panel} flex flex-col gap-3`}>
          <h3 id="check-food" ref={heading} tabIndex={-1} className="m-0 scroll-mt-24 text-[20px] font-semibold outline-none">
            Check your food
          </h3>
          <p role="status" className="m-0 text-[15px]">
            {[notice, rows.length ? `${ready.length} ready, ${waiting} to check.` : notice ? '' : 'Nothing to check.'].filter(Boolean).join(' ')}
          </p>
          <ul className="m-0 flex list-none flex-col p-0 empty:hidden">
            {rows.map((row) => {
              const food = foods.find((f) => f.id === row.id);
              const blocked = food && !usableIds.includes(food.id);
              const avoided = foods.filter((f) => row.mentions?.includes(f.id) && isExcluded(f, filters.exclude));
              const grams = gramsIn(row);
              const badGrams = row.gramsText.trim() !== '' && !validGrams(grams);
              const remove = () => {
                setRows(rows.filter((r) => r.key !== row.key));
                setNotice('');
                setMoved((n) => n + 1);
              };
              return (
                <li key={row.key} className="flex flex-col gap-2 border-b border-line py-3">
                  <p className="m-0 break-words text-[16px] font-medium">“{row.text}”</p>
                  {row.out ? (
                    <p className="m-0 text-[15px]">Read as: do not add{food ? ` ${food.name.toLowerCase()}` : ' this'}. To keep a food out of suggestions too, use Leave out foods above.</p>
                  ) : (
                    <>
                      {row.notes.map((note) => (
                        <p key={note} className="m-0 text-[15px]">
                          {note}
                        </p>
                      ))}
                      {avoided.length ? <p className="m-0 text-[15px] font-medium text-danger">Names a food you leave out: {avoided.map((f) => f.name).join(', ')}.</p> : null}
                      {blocked ? <p className="m-0 text-[15px] font-medium text-danger">{food.name} does not match your choices above, so it cannot be added.</p> : null}
                      <div className="flex items-end gap-2">
                        <Select
                          label={`Food for ${row.text}`}
                          value={row.id}
                          // The amount and price were for the old food, so they go too.
                          onChange={(e) => edit(row.key, { id: e.target.value, gramsText: '', rupees: undefined, check: false, notes: [] })}
                        >
                          <option value="">Pick a food</option>
                          <FoodOptions list={blocked ? [food, ...usable] : usable} />
                        </Select>
                        <label className="flex w-24 flex-none flex-col gap-2 text-[15px] font-medium">
                          Grams
                          <input
                            aria-label={`Grams for ${row.text}`}
                            aria-invalid={badGrams || undefined}
                            inputMode="decimal"
                            autoComplete="off"
                            value={row.gramsText}
                            onChange={(e) => edit(row.key, { gramsText: e.target.value, check: false })}
                            className={`box-border min-h-12 w-full rounded-xl bg-paper px-3 text-right text-[16px] font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${badGrams ? 'border-2 border-danger' : 'border border-line-strong'}`}
                          />
                        </label>
                      </div>
                      {food ? (
                        <p className={hint}>{validGrams(grams) ? `About ${measureText({ food, grams })} of ${food.name.toLowerCase()}.` : `Enter 1 to 1000 g. One portion is ${measureText(portion(food))}, about ${food.grams} g.`}</p>
                      ) : null}
                    </>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {row.out ? null : (
                      <>
                        <Button size="small" variant="volt" aria-label={`Add ${row.text} to my plate`} aria-disabled={!canAdd(row)} onClick={() => add(canAdd(row) ? [row] : [])}>
                          Add
                        </Button>
                        {/* Stays after it is pressed, so focus is not lost. */}
                        {food && !blocked ? (
                          <Button size="small" variant="light" aria-label={`Use one portion for ${row.text}`} onClick={() => edit(row.key, { gramsText: String(food.grams), check: false })}>
                            Use one portion
                          </Button>
                        ) : null}
                      </>
                    )}
                    <Button size="small" variant="light" aria-label={`Remove ${row.text} from this list`} onClick={remove}>
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          {ready.length > 1 ? (
            <Button variant="volt" className="self-start" onClick={() => add(ready)}>
              Add {ready.length} ready foods to my plate
            </Button>
          ) : null}
          <p className={hint}>We read simple cooked or raw foods. Oil, ghee, salt and spices are not counted. This list is not saved or sent.</p>
        </section>
      ) : null}
    </section>
  );
}
