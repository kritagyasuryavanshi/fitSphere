'use client';

import { buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { finishedBetween, isDone, sourceOf } from '@/lib/train';
import { useTrainStore } from './store';

const day = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const workouts = (n: number) => `${n} ${n === 1 ? 'workout' : 'workouts'}`;

/** Today's way into /train, for any day. Picks up an open workout. The week's count is from this browser only, and says so. */
export function WorkoutNow({ userId, from, to }: { userId: string; from: string; to: string }) {
  const { store } = useTrainStore(userId);
  const week = finishedBetween(store.history, from, to).length;
  return (
    <section aria-labelledby="workout-now" className="flex flex-wrap items-center justify-between gap-4 rounded-panel bg-mist p-6">
      <div className="min-w-0">
        <h2 id="workout-now" className="m-0 text-[20px] font-semibold">
          Workout now
        </h2>
        <p className="m-0 break-words text-[15px] text-ink-soft">
          {store.draft ? `${store.draft.title} is still open, with everything you logged.` : 'Pick by time and equipment, run boxing rounds, or log your own.'}
        </p>
        {week ? <p className="m-0 mt-1 text-[14px] text-ink-soft">{workouts(week)} this week, saved only in this browser. Not part of your weekly goal.</p> : null}
      </div>
      <Link href="/train" className={buttonClass({ variant: 'ink' })}>
        {store.draft ? 'Continue workout' : 'Open Workout now'}
      </Link>
    </section>
  );
}

/** On Progress: the workouts logged in Train, kept apart from the saved records. Nothing shows without any. */
export function BrowserWorkouts({ userId }: { userId: string }) {
  const { store } = useTrainStore(userId);
  if (!store.history.length) return null;
  return (
    <section aria-labelledby="browser-workouts" className="flex flex-col gap-3">
      <h2 id="browser-workouts" className="m-0 font-display text-[28px] font-normal uppercase leading-none">
        Saved in this browser
      </h2>
      <p className="m-0 max-w-[64ch] text-[15px] text-ink-soft">
        Workouts you logged in Train. They are only in this browser, so other devices and your coach do not see them, and they are not in the numbers and records on this page.
      </p>
      <ul className="m-0 flex list-none flex-col border-t border-line p-0">
        {store.history.slice(0, 5).map((w) => (
          <li key={w.id} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-line py-2.5 text-[15px]">
            <span className="min-w-0 break-words font-medium">{w.title}</span>
            <span className="text-muted">
              {sourceOf(w)} · {day.format(w.finishedAt ?? w.startedAt)} · {w.entries.filter(isDone).length} of {w.entries.length} complete
            </span>
          </li>
        ))}
      </ul>
      <Link href="/train" className="flex min-h-11 items-center self-start text-[15px] font-medium underline underline-offset-4">
        {store.history.length > 5 ? `See more of your ${workouts(store.history.length)} in Train` : 'Open Train'}
      </Link>
    </section>
  );
}
