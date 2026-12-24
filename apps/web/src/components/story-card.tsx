'use client';

import { Button } from '@fitsphere/ui';
import { useRef, useState } from 'react';
import { storyText, wrapWords, type Story } from '@/lib/story-card';
import { useHydrated } from '@/lib/use-hydrated';

const W = 1080;
const H = 1920;
const EDGE = 96;

/** Draws the card in the page's own fonts and colours. Everything stays on the device. */
async function draw(story: Story, title: HTMLElement): Promise<Blob | null> {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  if (!c) return null;
  const display = getComputedStyle(title).fontFamily;
  const body = getComputedStyle(document.body).fontFamily;
  const root = getComputedStyle(document.documentElement);
  const colour = (name: string, fallback: string) => root.getPropertyValue(name).trim() || fallback;
  const volt = colour('--color-volt', '#d4f000');
  // A font that does not load only changes the look.
  await Promise.all([document.fonts.load(`200px ${display}`), document.fonts.load(`600 60px ${body}`)]).catch(() => undefined);

  c.fillStyle = colour('--color-ink', '#111111');
  c.fillRect(0, 0, W, H);
  c.fillStyle = volt;
  c.fillRect(0, 0, W, 24);
  c.beginPath();
  c.arc(EDGE + 28, 300, 28, 0, Math.PI * 2);
  c.fill();

  c.textBaseline = 'top';
  let y = 520;
  c.font = `200px ${display}`;
  for (const row of wrapWords(story.headline.toUpperCase(), W - EDGE * 2, (s) => c.measureText(s).width)) {
    c.fillText(row, EDGE, y, W - EDGE * 2);
    y += 220;
  }
  y += 60;
  c.fillStyle = colour('--color-paper', '#ffffff');
  c.font = `600 60px ${body}`;
  for (const line of story.lines) {
    for (const row of wrapWords(line, W - EDGE * 2, (s) => c.measureText(s).width)) {
      c.fillText(row, EDGE, y, W - EDGE * 2);
      y += 84;
    }
  }
  c.font = `80px ${display}`;
  c.fillText('FITSPHERE', EDGE, H - 340);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Optional: a picture for the athlete's own story, made and saved on this device. Nothing is uploaded or posted. */
export function StoryCard({ story }: { story: Story }) {
  const hydrated = useHydrated();
  const title = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const save = async () => {
    if (busy || !title.current) return;
    setBusy(true);
    setMessage('');
    try {
      const blob = await draw(story, title.current);
      if (!blob) throw new Error('no picture');
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: 'fitsphere-story.png' });
      document.body.append(a);
      a.click();
      a.remove();
      // Some browsers read the picture after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage('Picture ready. Check your downloads.');
    } catch {
      setMessage('Your browser could not make the picture.');
    }
    setBusy(false);
  };

  return (
    <details className="rounded-panel border border-line px-5 py-2">
      <summary className="min-h-11 cursor-pointer py-2.5 text-[16px] font-medium">Make a story card</summary>
      <div className="flex flex-col items-start gap-3 pb-4 pt-2">
        <p ref={title} className="m-0 font-display text-[32px] uppercase leading-none">
          {story.headline}
        </p>
        <p className="m-0 text-[15px]">
          <span className="font-medium">Everything on the picture:</span> {storyText(story)}
        </p>
        <p className="m-0 max-w-[60ch] text-[14px] text-muted">
          Your name, coach, plan, weights, injuries and notes are left out. The picture is made on this device and saved to it. We do not get it, and nothing is posted.
        </p>
        <Button variant="light" size="small" disabled={!hydrated} aria-disabled={busy || undefined} onClick={save}>
          Download story card
        </Button>
        <p role="status" className="m-0 text-[14px] empty:hidden">
          {message}
        </p>
      </div>
    </details>
  );
}
