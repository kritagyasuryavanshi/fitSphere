import { describe, expect, it, vi } from 'vitest';
import { allRows } from './all-rows';

const table = Array.from({ length: 2500 }, (_, i) => i);

describe('allRows', () => {
  it('reads every page, past the 1,000-row cap', async () => {
    const page = vi.fn(async (from: number, to: number) => ({ data: table.slice(from, to + 1), error: null }));
    const { data } = await allRows(page);
    expect(data).toEqual(table);
    expect(page).toHaveBeenCalledTimes(3);
    expect(page).toHaveBeenNthCalledWith(2, 1000, 1999);
  });

  it('makes one call when everything fits', async () => {
    const page = vi.fn(async () => ({ data: [1, 2], error: null }));
    expect((await allRows(page)).data).toEqual([1, 2]);
    expect(page).toHaveBeenCalledTimes(1);
  });

  it('passes an error through', async () => {
    const error = new Error('boom');
    expect(await allRows(async () => ({ data: null, error }))).toEqual({ data: null, error });
  });
});
