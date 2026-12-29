'use client';

import { buttonClass } from '@fitsphere/ui';
import { clearRest } from '@/lib/rest-timer';
import { logOut } from './actions';

/** Logs out, and ends a rest between sets still running in this tab, so it is not there on the next sign-in. */
export function LogOut() {
  return (
    <form action={logOut} onSubmit={clearRest}>
      <button type="submit" className={buttonClass({ variant: 'light' })}>
        Log out
      </button>
    </form>
  );
}
