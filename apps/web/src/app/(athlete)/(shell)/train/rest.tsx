'use client';

import { clock } from '@fitsphere/core';
import { Button } from '@fitsphere/ui';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { clearRest, readRest } from '@/lib/rest-timer';
import { useWakeLock } from '../../(player)/session/[id]/timer-hooks';
import { accountChanged } from './store';

/**
 * The rest after a set, worked out from its saved start each time, so a locked phone or a reload loses nothing.
 * Give it the scope as its key: one of these is one rest. With no rest saved for the scope it shows nothing.
 */
export function Rest({ userId, scope, setNo }: { userId: string; scope: string; setNo: number }) {
  const [over, setOver] = useState(false);

  const subscribe = useCallback(
    (notify: () => void) => {
      if (!readRest(scope)) return () => {};
      const id = setInterval(() => {
        // Logged out in another tab: the rest goes, and nothing says it ended.
        if (accountChanged(userId)) clearRest();
        else if (!readRest(scope)) {
          setOver(true);
          navigator.vibrate?.([200, 100, 200]);
        }
        if (!readRest(scope)) clearInterval(id);
        notify();
      }, 200);
      return () => {
        clearInterval(id);
        // Next.js keeps a page we leave and shows it again on return: "Rest over" would be old news by then.
        setOver(false);
      };
    },
    [scope, userId],
  );
  const seconds = useSyncExternalStore(
    subscribe,
    () => Math.ceil((readRest(scope)?.remainingMs ?? 0) / 1000),
    () => 0,
  );
  useWakeLock(seconds > 0);

  return (
    <>
      {seconds || over ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-panel bg-ink p-4 text-paper">
          <div>
            <p className="m-0 text-[14px] text-line-strong">{seconds ? `Rest before set ${setNo}` : 'Rest over'}</p>
            <p role="timer" aria-label="Rest left" className="m-0 font-display text-[48px] leading-none tabular-nums">
              {clock(seconds * 1000)}
            </p>
          </div>
          {seconds ? (
            <Button
              variant="ghost"
              size="small"
              onClick={() => {
                clearRest();
                // The panel stays, so a second tap does not land on Undo.
                setOver(true);
              }}
            >
              Skip rest
            </Button>
          ) : null}
        </div>
      ) : null}
      <p aria-live="assertive" className="sr-only">
        {over && !seconds ? `Rest over. Set ${setNo}.` : ''}
      </p>
    </>
  );
}
