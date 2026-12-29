'use client';

import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { accountFrom, dayKey, emptyJournal, mergeInto, parseJournal, prune, serializeJournal, type Journal } from '@/lib/nutrition-journal';

// The journal lives in this tab's memory until the person turns saving on. Then the saved copy is the only copy:
// memory is emptied, and every change takes its turn across tabs and reads the newest saved copy first.
// So two tabs do not lose each other's changes, and an erased history cannot come back from an old tab.

const listeners = new Set<() => void>();
const refresh = () => listeners.forEach((listener) => listener());

/** Checks again when another tab writes, when the person comes back to this tab, and at midnight. */
function subscribe(listener: () => void) {
  let timer = 0;
  const wake = () => {
    window.clearTimeout(timer);
    const now = new Date();
    timer = window.setTimeout(wake, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 50);
    listener();
  };
  wake();
  listeners.add(listener);
  const events = ['storage', 'focus', 'pageshow'];
  events.forEach((e) => window.addEventListener(e, wake));
  document.addEventListener('visibilitychange', wake);
  return () => {
    window.clearTimeout(timer);
    listeners.delete(listener);
    events.forEach((e) => window.removeEventListener(e, wake));
    document.removeEventListener('visibilitychange', wake);
  };
}

const readAccount = () => accountFrom(document.cookie);
const readToday = () => dayKey(new Date());
const keyOf = (account: string) => `fitsphere.journal.${account}`;

function readRaw(account: string): string | null {
  if (account === 'unknown') return null;
  try {
    return localStorage.getItem(keyOf(account));
  } catch {
    return null;
  }
}
const readSaved = (account: string) => {
  const raw = readRaw(account);
  return raw === null ? null : parseJournal(raw);
};

export const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Used as a React key, so everything typed by one account is dropped when the account changes. */
export const useAccount = () => useSyncExternalStore(subscribe, readAccount, () => 'guest');
/** Empty until the page is ready in the browser. */
export const useToday = () => useSyncExternalStore(subscribe, readToday, () => '');

/** Browsers pass a saved change to other tabs a moment later, so the next tab waits this long before it reads. */
const SETTLE_MS = 50;
const NO_LOCK = 'This browser cannot save your journal safely. Nothing was changed.';

/**
 * Runs one task at a time across all tabs. The task checks and reads everything again, because it may have waited.
 * Null when the browser has no locks, and then the task did not run.
 */
function inTurn(account: string, task: () => boolean): Promise<boolean | null> {
  return new Promise((resolve) => {
    if (!navigator.locks) {
      resolve(null);
      return;
    }
    navigator.locks
      .request(keyOf(account), async () => {
        const done = task();
        resolve(done);
        if (done) await new Promise((next) => setTimeout(next, SETTLE_MS));
      })
      .catch(() => resolve(null));
  });
}

type Change = (journal: Journal) => Journal;
const hasEntries = (j: Journal) => j.meals.length > 0 || Object.keys(j.water).length > 0;

export function useJournal(account: string) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(account), () => null);
  const saved = useMemo(() => (raw === null ? null : parseJournal(raw)), [raw]);
  const epoch = saved?.epoch ?? '';
  const [temp, setTemp] = useState<Journal>(emptyJournal);
  const [undoChange, setUndoChange] = useState<Change | null>(null);
  const [notice, setNotice] = useState('');

  // The history this tab showed was erased or replaced, here or in another tab. Drop what could bring any of it back.
  const [seen, setSeen] = useState(epoch);
  if (seen !== epoch) {
    setSeen(epoch);
    setUndoChange(null);
    if (seen) setTemp(emptyJournal);
  }

  // The newest temporary journal, for a task that waited for its turn. It is emptied together with `temp` above.
  const tempRef = useRef<Journal>(emptyJournal);
  const epochRef = useRef(epoch);
  useLayoutEffect(() => {
    if (epochRef.current && epochRef.current !== epoch) tempRef.current = emptyJournal;
    epochRef.current = epoch;
  }, [epoch]);
  const keepTemp = (journal: Journal) => {
    tempRef.current = journal;
    setTemp(journal);
  };
  // A second press while the first one waits must not start or undo twice.
  const starting = useRef(false);
  const undone = useRef<Change | null>(null);

  /** False when this tab is out of date. The screen then updates, and the person can look and try again. */
  const isCurrent = (): boolean => {
    const problem =
      readAccount() !== account ? 'The account in this browser changed. Nothing was done.' : (readSaved(account)?.epoch ?? '') !== epoch ? 'Your saved history changed in another tab. Nothing was done. Check it and try again.' : '';
    if (problem) {
      setNotice(problem);
      refresh();
    }
    return !problem;
  };

  const write = (id: string, journal: Journal): boolean => {
    try {
      localStorage.setItem(keyOf(account), serializeJournal({ epoch: id, journal: prune(journal, readToday()) }));
    } catch {
      setNotice('Your browser did not let us save this. Nothing was changed.');
      return false;
    }
    refresh();
    return true;
  };

  const persist = async (task: () => boolean): Promise<boolean> => {
    const done = await inTurn(account, task);
    if (done === null) setNotice(NO_LOCK);
    return done === true;
  };

  /** True only when the change was made. */
  const commit = async (change: Change, message: string, revert: Change | null = null): Promise<boolean> => {
    const finish = () => {
      setUndoChange(() => revert);
      setNotice(message);
      return true;
    };
    // Not saved: only this tab has it, so no lock is needed.
    if (!epoch) {
      if (!isCurrent()) return false;
      keepTemp(change(tempRef.current));
      return finish();
    }
    return persist(() => {
      const now = isCurrent() ? readSaved(account) : null;
      return now !== null && write(now.epoch, change(now.journal)) && finish();
    });
  };

  const remove = (): boolean => {
    // Nothing saved is fine: another tab erased it first. A newer history is not, because the person has not seen it.
    if ((readAccount() !== account || readRaw(account) !== null) && !isCurrent()) return false;
    try {
      if (readRaw(account) !== null) localStorage.removeItem(keyOf(account));
    } catch {
      setNotice('Your browser did not let us erase the history. Clear the data for this site in your browser settings.');
      return false;
    }
    keepTemp(emptyJournal);
    setUndoChange(null);
    setNotice('Erased. Saving is off.');
    refresh();
    return true;
  };

  return {
    journal: saved?.journal ?? temp,
    saving: saved !== null,
    canSave: account !== 'unknown',
    signedIn: account !== 'guest',
    /** Something is saved, but we cannot read it. */
    damaged: raw !== null && saved === null,
    /** This tab logged food before another tab turned saving on. */
    leftover: saved !== null && hasEntries(temp),
    notice,
    canUndo: undoChange !== null,
    setNotice,
    isCurrent,
    commit,
    undo: async () => {
      if (!undoChange || undone.current === undoChange) return;
      undone.current = undoChange;
      if (!(await commit(undoChange, 'Undone.'))) undone.current = null;
    },
    startSaving: async () => {
      if (starting.current) return;
      starting.current = true;
      await persist(() => {
        if (!isCurrent() || readRaw(account) !== null || !write(newId(), tempRef.current)) return false;
        keepTemp(emptyJournal);
        setNotice('Saving is on. Your journal is kept in this browser.');
        return true;
      });
      starting.current = false;
    },
    saveLeftover: async () => {
      // Read in turn, so a second press finds it empty and adds nothing twice.
      if (await commit((j) => mergeInto(tempRef.current)(j), 'Added to your saved history.')) keepTemp(emptyJournal);
    },
    erase: async (): Promise<boolean> => {
      const done = await inTurn(account, remove);
      if (done !== null) return done;
      // Without locks no tab can save, so nothing can write the history back.
      if (!navigator.locks || readRaw(account) === null) return remove();
      setNotice(NO_LOCK);
      return false;
    },
  };
}

export type JournalStore = ReturnType<typeof useJournal>;
