'use client';

import { Button } from '@fitsphere/ui';
import { keepMine, type Op } from '@/lib/session-log';
import { setLine } from './one-set';
import { useSessionStore } from './session-store';

/** What has not reached the server, in words, with the choices only the athlete can make. Shows nothing when all is saved. */
export function WaitingSets({ store, titleOf = () => '' }: { store: ReturnType<typeof useSessionStore>; titleOf?: (op: Op) => string }) {
  const { saved, outcome, volatile, change, takeTheirs } = store;
  const refused = saved.unsent.filter((o) => o.error);
  const waiting = saved.unsent.length - refused.length;
  const sets = `${waiting} ${waiting === 1 ? 'change is' : 'changes are'}`;
  return (
    <>
      <p role="status" className={outcome === 'sent' ? 'sr-only' : 'm-0 rounded-card bg-mist px-4 py-3 text-[15px]'}>
        {outcome === 'account'
          ? `${sets} not sent: another account is signed in here. Sign in again as the person who logged them.`
          : outcome === 'waiting'
            ? `${sets} not sent yet. ${volatile ? 'Your browser blocks storage, so keep this page open' : 'Kept in this browser'}. We try again by ourselves.`
            : outcome === 'signedOut'
              ? `${sets} not sent: you are signed out. ${volatile ? 'Your browser blocks storage, so sign in on another tab' : 'Kept in this browser until you sign in'}.`
              : ''}
        {outcome === 'signedOut' ? (
          <a href="/sign-in" target={volatile ? '_blank' : undefined} className="ml-2 inline-flex min-h-11 items-center font-medium underline underline-offset-4">
            Sign in
          </a>
        ) : null}
      </p>
      {refused.map((op) => {
        const name = `${titleOf(op)}${titleOf(op) ? ', set' : 'Set'} ${op.setNo}`;
        return (
          <section key={op.id} role="alert" aria-label={`${name} is not saved`} className="flex flex-col gap-2 rounded-card border-2 border-danger p-4">
            <p className="m-0 text-[15px]">
              <strong>{name} is not saved.</strong> {op.error}
              {op.theirs !== undefined ? ` Saved there: ${op.theirs ? setLine(op.theirs) : 'removed'}. Yours: ${op.set ? setLine(op.set) : 'removed'}.` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="small" className="min-h-11" onClick={() => change((s) => ({ ...s, unsent: keepMine(s.unsent, op.id) }))}>
                {op.theirs !== undefined ? 'Keep mine' : 'Try again'}
              </Button>
              <Button size="small" variant="light" className="min-h-11" onClick={() => (op.theirs !== undefined ? takeTheirs(op) : change((s) => ({ ...s, unsent: s.unsent.filter((o) => o.id !== op.id) })))}>
                {op.theirs !== undefined ? 'Use the other one' : 'Discard my change'}
              </Button>
            </div>
          </section>
        );
      })}
    </>
  );
}

/** Sends what a session left behind, from any page that shows this. */
export function SendWaitingSets({ athlete }: { athlete: string }) {
  return <WaitingSets store={useSessionStore(athlete)} />;
}
