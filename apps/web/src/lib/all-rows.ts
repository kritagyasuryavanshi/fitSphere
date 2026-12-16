// The API returns at most 1,000 rows a request (max_rows in supabase/config.toml). Reads every page of a query.
// The query must have a stable order, or rows can repeat or go missing between pages.
export async function allRows<T, E>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: E | null }>, size = 1000) {
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error || !data) return { data: null, error };
    rows.push(...data);
    if (data.length < size) return { data: rows, error: null };
  }
}
