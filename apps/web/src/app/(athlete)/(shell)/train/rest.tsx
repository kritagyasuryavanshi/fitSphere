'use client';

import { clock } from '@fitsphere/core';
import { Button } from '@fitsphere/ui';
import { useRest } from '../../(player)/session/[id]/timer-hooks';

/**
 * The rest after a set, worked out from its saved start each time, so a locked phone or a reload loses nothing.
 * Give it the scope as its key: one of these is one rest. With no rest saved for the scope it shows nothing.
 */
export function Rest({ userId, scope, setNo }: { userId: string; scope: string; setNo: number }) {
  const { seconds, over, end } = useRest(userId, scope);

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
              // The panel stays, so a second tap does not land on Undo.
              onClick={end}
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
