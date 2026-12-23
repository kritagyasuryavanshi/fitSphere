'use client';

import { useEffect, useState } from 'react';
import { MomentLoader } from '@/components/moment-loader';

/** Loads the guides animation only when the person scrolls near it, so it does not compete with the meal tools. */
export function GuidesMoment() {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const guides = document.getElementById('guides');
    // The animation needs IntersectionObserver too. Without it, the guides stay as plain text.
    if (!guides || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setNear(true);
      },
      // Early enough for its styles to arrive before the section is seen.
      { rootMargin: '400px 0px' },
    );
    observer.observe(guides);
    return () => observer.disconnect();
  }, []);
  return near ? <MomentLoader /> : null;
}
