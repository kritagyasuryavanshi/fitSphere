import { indiaToday } from '@fitsphere/core';
import { supabaseServer } from '@/lib/supabase/server';

const kg = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const WEEKS = 8;

/**
 * Best lift for one rep per exercise, with the change over 8 weeks. RLS decides what the reader sees: an athlete all of
 * theirs, a coach the maxes the athlete entered and the logs of the coach's own programs. Nothing to show renders nothing.
 */
/** `categories` limits the list to lifts from those sports, so a Boxing page shows no gym lifts. */
export async function BestLifts({ athlete, coach = false, categories }: { athlete: string; coach?: boolean; categories?: readonly string[] }) {
  const supabase = await supabaseServer();
  const then = new Date(`${indiaToday()}T00:00:00Z`);
  then.setUTCDate(then.getUTCDate() - WEEKS * 7);
  const [now, before] = await Promise.all([
    supabase.rpc('best_lifts', { athlete }),
    supabase.rpc('best_lifts', { athlete, before: then.toISOString().slice(0, 10) }),
  ]);
  if (now.error) throw now.error;
  if (before.error) throw before.error;
  if (!now.data.length) return null;
  const { data: items, error } = await supabase.from('content_items').select('id, title, disciplines(category_id)').in('id', now.data.map((l) => l.item_id));
  if (error) throw error;
  const rows = now.data
    .flatMap((l) => {
      const item = items.find((i) => i.id === l.item_id);
      const title = item && (!categories || categories.includes(item.disciplines.category_id)) ? item.title : undefined;
      const old = before.data.find((b) => b.item_id === l.item_id);
      return title ? [{ ...l, title, change: old ? Math.round((l.kg - old.kg) * 10) / 10 : null }] : [];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
  if (!rows.length) return null;

  return (
    <section aria-labelledby="best-lifts" className="flex flex-col gap-3">
      <h2 id="best-lifts" className={coach ? 'm-0 text-[20px] font-semibold' : 'm-0 font-display text-[28px] font-normal uppercase leading-none'}>
        Best lifts, one rep
      </h2>
      <ul className="m-0 flex list-none flex-col border-t border-line p-0 text-[15px]">
        {rows.map((r) => (
          <li key={r.item_id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-2.5">
            <span className="font-medium">{r.title}</span>
            <span className="text-muted">
              <strong className="font-semibold text-ink">
                {r.estimated ? 'About ' : ''}
                {kg.format(r.kg)} kg
              </strong>{' '}
              · {day.format(new Date(`${r.on_date}T00:00:00Z`))}
              {r.change !== null ? ` · ${r.change === 0 ? 'no change' : `${r.change > 0 ? 'up' : 'down'} ${kg.format(Math.abs(r.change))} kg`} in ${WEEKS} weeks` : ''}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-0 text-[13px] text-muted">
        The max {coach ? 'the athlete' : 'you'} entered, or a heavier lift since. &ldquo;About&rdquo; means worked out from sets of 2 to 10 reps.
        {coach ? ' Counts logs from your programs only.' : ''} Self-reported.
      </p>
    </section>
  );
}
