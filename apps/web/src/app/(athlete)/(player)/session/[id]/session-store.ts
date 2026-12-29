'use client';

import { unstable_rethrow } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { accountChanged } from '@/app/(athlete)/(shell)/train/store';
import { accountFrom } from '@/lib/nutrition-journal';
import { parseSaved, putOp, savedKey, serializeSaved, settle, type Op, type Saved } from '@/lib/session-log';
import { sendSet } from './actions';

const listeners = new Set<() => void>();
/** Used only where the browser refuses storage: the session still works until the page is closed. */
const memory = new Map<string, string>();

function read(athlete: string): string | null {
  const key = savedKey(athlete);
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(athlete: string, edit: (s: Saved) => Saved) {
  const key = savedKey(athlete);
  const raw = serializeSaved(edit(parseSaved(read(athlete))));
  try {
    localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Sets the server confirmed since this page loaded, so none disappears before the page's own data catches up. */
let confirmed: { athlete: string; ops: Op[] } = { athlete: '', ops: [] };
const none: Op[] = [];
const confirmedFor = (athlete: string) => (confirmed.athlete === athlete ? confirmed.ops : none);
const confirm = (athlete: string, op: Op) => {
  confirmed = { athlete, ops: putOp(confirmedFor(athlete), op) };
};

/** account: another person is signed in here now, so the sets wait for the one who logged them. */
export type Outcome = 'sent' | 'waiting' | 'signedOut' | 'account';
let sending: Promise<Outcome> | null = null;

async function sendWaiting(athlete: string): Promise<Outcome> {
  for (;;) {
    const op = parseSaved(read(athlete)).unsent.find((o) => !o.error);
    if (!op) return 'sent';
    if (accountChanged(athlete)) return accountFrom(document.cookie) === 'guest' ? 'signedOut' : 'account';
    let result;
    try {
      result = await sendSet(athlete, op);
    } catch (e) {
      // A redirect, such as to finish sign-up, goes on. Anything else is the network or a restarting server: the set waits.
      unstable_rethrow(e);
      return 'waiting';
    }
    if ('retry' in result) return result.retry === 'server' ? 'waiting' : result.retry;
    if ('error' in result) {
      const { error, theirs } = result;
      write(athlete, (s) => ({ ...s, unsent: settle(s.unsent, op.id, error, theirs) }));
    } else {
      confirm(athlete, op);
      write(athlete, (s) => ({ ...s, unsent: settle(s.unsent, op.id) }));
    }
  }
}

/** One sender at a time, also across tabs, so an old change can never land after a newer one. */
function send(athlete: string): Promise<Outcome> {
  const work = () => sendWaiting(athlete);
  const run = async () => (navigator.locks ? await navigator.locks.request('fitsphere-sets', work) : await work());
  return (sending ??= run().finally(() => {
    sending = null;
  }));
}

const RETRY_MS = 15_000;

/** The session's copy in this browser, and the sender that empties its waiting sets. */
export function useSessionStore(athlete: string) {
  const raw = useSyncExternalStore(subscribe, () => read(athlete), () => null);
  const saved = useMemo(() => parseSaved(raw), [raw]);
  const done = useSyncExternalStore(subscribe, () => confirmedFor(athlete), () => none);
  const [outcome, setOutcome] = useState<Outcome>('sent');

  const flush = useCallback(async () => {
    const result = await send(athlete);
    setOutcome(result);
    return result;
  }, [athlete]);

  // The newest waiting change starts a send. While any wait, they are tried again on a timer and when the phone is back.
  const waiting = saved.unsent.filter((o) => !o.error).map((o) => o.id).join();
  useEffect(() => {
    if (!waiting) return;
    const again = () => void flush();
    again();
    const id = setInterval(again, RETRY_MS);
    const events = ['online', 'focus', 'pageshow'];
    events.forEach((e) => window.addEventListener(e, again));
    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, again));
    };
  }, [waiting, flush]);

  return {
    saved,
    confirmed: done,
    /** Why sets still wait after a try; 'sent' while none do. */
    outcome: waiting ? outcome : ('sent' as const),
    /** The browser refused storage, so waiting sets are lost when the page closes. */
    volatile: memory.has(savedKey(athlete)),
    change: (edit: (s: Saved) => Saved) => write(athlete, edit),
    /** The athlete looked at the other phone's numbers and takes them. */
    takeTheirs: (op: Op) => {
      confirm(athlete, { ...op, set: op.theirs ?? null });
      write(athlete, (s) => ({ ...s, unsent: settle(s.unsent, op.id) }));
    },
    flush,
  };
}
