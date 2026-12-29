'use client';

import { Button } from '@fitsphere/ui';
import { useActionState } from 'react';
import { useHydrated } from '@/lib/use-hydrated';
import { startPlan } from './actions';

export function StartForm({ program, slug, label = 'Start free' }: { program: string; slug: string; label?: string }) {
  const [state, action, pending] = useActionState(startPlan, {});
  const hydrated = useHydrated();
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <input type="hidden" name="program" value={program} />
      <input type="hidden" name="slug" value={slug} />
      <Button type="submit" variant="volt" disabled={!hydrated || pending}>
        {label}
      </Button>
      <label className="flex min-h-11 items-center gap-2 text-[15px]">
        <input type="checkbox" name="remind" className="size-5 accent-ink" />
        Email me a reminder before my sessions
      </label>
      {state.error ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
