'use client';

import { useEffect } from 'react';

// No diagnostics on normal navigation. Hashes are local to the browser.
export function PhoneTest() {
  useEffect(() => {
    if (location.hash !== '#phone-audit' && location.hash !== '#phone-step') return;
    const controller = new AbortController();
    void import('./phone-run').then(({ mount }) => {
      if (!controller.signal.aborted) mount(controller.signal);
    });
    return () => controller.abort();
  }, []);
  return null;
}
