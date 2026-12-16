'use client';

import { Button, Input } from '@fitsphere/ui';
import { useState, useTransition } from 'react';
import { parseLoad } from '@/lib/session-player';
import { useHydrated } from '@/lib/use-hydrated';
import { saveLiftMax } from './actions';
import { offline, orOffline } from './offline';
import type { BestLift } from './player';

/** Where the planned kg comes from, and the field to enter or correct the best lift. Open while none is known. */
export function BestLiftForm({ session, item, percent, best }: { session: string; item: string; percent: number; best: BestLift | null }) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(!best);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-3 rounded-card bg-mist p-4">
      <p className="m-0 text-[15px] text-ink-soft">
        {best ? (
          <>
            Your coach planned <strong>{percent}%</strong> of your best lift, {best.estimated ? 'about ' : ''}
            <strong>{best.kg} kg</strong> for one rep{best.estimated ? ', worked out from your logs' : ''}.
          </>
        ) : (
          <>
            Your coach planned <strong>{percent}%</strong> of your best lift. What is the most you can lift for one good rep? If you do not know, do not test
            it alone: leave this and start light. We work it out from your logs next time.
          </>
        )}
      </p>
      {open ? (
        <form
          noValidate
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const kg = parseLoad(value);
            if (!kg) return setError('Enter your best lift in kg, up to 500.');
            setError('');
            start(async () => {
              const result = await orOffline(() => saveLiftMax(session, item, kg), offline('Your best lift'));
              if ('error' in result) setError(result.error);
              else setOpen(false);
            });
          }}
        >
          <Input label="Best lift for one rep (kg)" inputMode="decimal" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} error={error || undefined} />
          <Button type="submit" variant="light" disabled={!hydrated || pending}>
            {pending ? 'Saving…' : 'Save best lift'}
          </Button>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 self-start text-[14px] font-medium underline underline-offset-4">
          Change best lift
        </button>
      )}
    </div>
  );
}
