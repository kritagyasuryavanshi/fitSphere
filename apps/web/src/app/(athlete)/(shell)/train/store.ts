'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { accountFrom } from '@/lib/nutrition-journal';
import { emptyStore, parseStore, serializeStore, storeKey, type Store } from '@/lib/train';

const listeners = new Set<() => void>();
const refresh = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  const events = ['storage', 'focus', 'pageshow'];
  events.forEach((e) => window.addEventListener(e, listener));
  return () => {
    listeners.delete(listener);
    events.forEach((e) => window.removeEventListener(e, listener));
  };
}

function read(userId: string): string | null {
  try {
    return localStorage.getItem(storeKey(userId));
  } catch {
    return null;
  }
}

/** Signed out, or another account signed in from another tab. A cookie we cannot read does not block. */
export function accountChanged(userId: string) {
  const account = accountFrom(document.cookie);
  return account !== 'unknown' && account !== `user-${userId}`;
}

/** The athlete's workouts in this browser. Each change is saved at once, so closing the tab loses nothing logged. */
export function useTrainStore(userId: string) {
  const raw = useSyncExternalStore(subscribe, () => read(userId), () => null);
  const store = useMemo(() => parseStore(raw), [raw]);
  const [notice, setNotice] = useState('');
  /** The last change was not saved, so the notice must be seen. */
  const [failed, setFailed] = useState(false);

  const refuse = (why: string) => {
    setNotice(why);
    setFailed(true);
    return false;
  };
  const save = (write: () => void): boolean => {
    if (accountChanged(userId)) return refuse('The account in this browser changed. Nothing was saved. Reload the page.');
    try {
      write();
    } catch {
      return refuse('Your browser did not let us save this. Nothing was changed.');
    }
    setFailed(false);
    refresh();
    return true;
  };

  return {
    store: store ?? emptyStore,
    /** Something is saved, but we cannot read it. */
    damaged: store === null,
    notice,
    failed,
    /** True when it was saved. Works on the newest saved copy, which another tab may have changed. */
    change: (edit: (s: Store) => Store, message = ''): boolean => {
      const now = parseStore(read(userId));
      const next = now && edit(now);
      if (!next || next === now) {
        refresh();
        return refuse('Nothing was changed. This workout may be open or finished in another tab.');
      }
      return save(() => {
        localStorage.setItem(storeKey(userId), serializeStore(next));
        setNotice(message);
      });
    },
    erase: () =>
      save(() => {
        localStorage.removeItem(storeKey(userId));
        setNotice('Erased from this browser.');
      }),
  };
}
