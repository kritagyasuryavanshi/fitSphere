'use client';

import { useEffect, useRef, useState, type SyntheticEvent } from 'react';

const SOURCES = [
  { src: '/video/sports.webm', type: 'video/webm' },
  { src: '/video/sports.mp4', type: 'video/mp4' },
];

/** Stops the video, cancels its download and shows the poster again. The next start attaches the sources afresh. */
function detach(video: HTMLVideoElement) {
  if (!video.firstChild) return;
  video.pause();
  video.replaceChildren();
  video.load();
}

function start(video: HTMLVideoElement) {
  if (!video.firstChild) {
    const sources = SOURCES.map(({ src, type }) => {
      const source = document.createElement('source');
      source.src = src;
      source.type = type;
      return source;
    });
    // The browser tries the sources in order, so an error on the last one means none of them works.
    const last = sources[sources.length - 1];
    last?.addEventListener('error', () => {
      if (last.parentNode === video) detach(video);
    });
    video.append(...sources);
  }
  video.muted = true;
  video.play().catch((error: unknown) => {
    // AbortError only means the video was paused or removed while it was still starting.
    if (error instanceof DOMException && error.name === 'AbortError') return;
    detach(video);
  });
}

/**
 * The muted sports montage behind sign-in. It starts paused for reduced motion, and a button stops it (WCAG 2.2.2).
 * The server sends only the poster: in WebKit, even a video that is not playing can hold up window.load.
 */
export function SportsVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  // Once a person uses the button, autoplay must not override their choice.
  const chosen = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let timer: number | undefined;
    const autoplay = () => {
      if (chosen.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      start(video);
    };
    // The timer lets the load event finish first.
    const afterLoad = () => {
      timer = window.setTimeout(autoplay, 0);
    };
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
    return () => {
      window.removeEventListener('load', afterLoad);
      window.clearTimeout(timer);
      detach(video);
    };
  }, []);

  // The label follows the video itself. "play" fires before the first frame, so a slow start can still be stopped.
  function sync(event: SyntheticEvent<HTMLVideoElement>) {
    setPlaying(!event.currentTarget.paused);
  }

  function toggle() {
    const video = ref.current;
    if (!video) return;
    chosen.current = true;
    if (video.paused) start(video);
    else video.pause();
  }

  return (
    <>
      <video
        ref={ref}
        aria-hidden="true"
        muted
        loop
        playsInline
        preload="none"
        poster="/video/sports-poster.jpg"
        onPlay={sync}
        onPause={sync}
        onEmptied={sync}
        onError={(event) => detach(event.currentTarget)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={toggle}
        className="absolute right-4 top-4 z-10 inline-flex min-h-11 items-center rounded-pill bg-black/40 px-4 text-[13px] font-medium text-paper backdrop-blur hover:bg-black/60 focus-visible:outline-paper md:right-8 md:top-7"
      >
        {playing ? 'Pause video' : 'Play video'}
      </button>
    </>
  );
}
