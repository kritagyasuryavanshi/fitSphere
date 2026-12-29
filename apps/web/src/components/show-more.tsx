'use client';

import { Button } from '@fitsphere/ui';
import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

/** A long list, a part at a time. `items` are the list's own <li> elements. Next keeps the page's state, so Back returns to the same length. */
export function ShowMore({ items, step = 10, label, noun, className }: { items: ReactNode[]; step?: number; label?: string; /** "coaches". */ noun: string; className: string }) {
  const [shown, setShown] = useState(step);
  const list = useRef<HTMLUListElement>(null);
  const more = () => {
    flushSync(() => setShown(shown + step));
    // The button can be gone now, so focus goes to the first new row.
    const next = list.current?.children[shown] as HTMLElement | undefined;
    next?.setAttribute('tabindex', '-1');
    next?.focus();
  };
  return (
    <>
      <ul ref={list} aria-label={label} className={className}>
        {items.slice(0, shown)}
      </ul>
      {items.length > shown ? (
        <Button variant="light" className="mt-4 self-start" onClick={more}>
          Show {Math.min(step, items.length - shown)} more
          <span className="sr-only">
            {' '}
            {noun}, {shown} of {items.length} shown
          </span>
        </Button>
      ) : null}
    </>
  );
}
