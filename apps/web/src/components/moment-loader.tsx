'use client';

import { useEffect } from 'react';

/** Loads taste-skill's moment loader (public/assets/moments) once this part of the page has hydrated, so the
 * moment never changes markup React has not claimed yet. */
export function MomentLoader() {
  useEffect(() => {
    const url = '/assets/moments/moments.js';
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).catch(() => undefined);
  }, []);
  return null;
}
