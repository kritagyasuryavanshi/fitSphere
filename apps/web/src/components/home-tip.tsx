'use client';

import { Button } from '@fitsphere/ui';
import { useSyncExternalStore } from 'react';

const KEY = 'fitsphere.home-tip';
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Only in a phone browser: not in the installed app, on a computer, or after "Not now". */
function due(): boolean {
  try {
    return matchMedia('(pointer: coarse) and (max-width: 767px)').matches && !matchMedia('(display-mode: standalone)').matches && !localStorage.getItem(KEY);
  } catch {
    // Storage is blocked, so "Not now" could not be remembered and the tip would come back each time.
    return false;
  }
}

/** One tip for someone who keeps coming back. Nothing installs by itself, and it never returns once closed. */
export function HomeTip() {
  const show = useSyncExternalStore(subscribe, due, () => false);
  if (!show) return null;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return (
    <section aria-labelledby="home-tip" className="flex flex-col items-start gap-3 rounded-panel border border-line p-5">
      <h2 id="home-tip" className="m-0 text-[20px] font-semibold">
        Open FitSphere from your home screen
      </h2>
      <p className="m-0 text-[15px] text-ink-soft">
        {apple ? 'In Safari, tap Share, then “Add to Home Screen”.' : 'In your browser menu, tap “Add to Home screen”.'} It still needs a connection to open.
      </p>
      <Button
        size="small"
        variant="light"
        onClick={() => {
          localStorage.setItem(KEY, 'closed');
          listeners.forEach((l) => l());
        }}
      >
        Not now
      </Button>
    </section>
  );
}
