'use client';

import { Button } from '@fitsphere/ui';
import { useEffect, useRef, useState } from 'react';
import { photoSuggestions } from '@/lib/food-entry';
import { hint } from './parts';

type Step = 'off' | 'loading' | 'ready' | 'reading';
type Reply = { ready?: boolean; failed?: boolean; unsupported?: boolean; results?: { label: string; score: number }[] };

/** Development only (see entry.tsx). Nothing downloads before the button is pressed, and the photo never leaves the worker. */
export function PhotoSuggest({ onPick }: { onPick: (dish: string) => void }) {
  const [step, setStep] = useState<Step>('off');
  const [message, setMessage] = useState('');
  const [dishes, setDishes] = useState<string[]>([]);
  const worker = useRef<Worker | null>(null);
  // Leaving this panel or page stops the worker. Next.js can keep a left page in memory, so the buttons go back to off too.
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
      setStep('off');
      setDishes([]);
    },
    [],
  );

  function stop(text: string) {
    worker.current?.terminate();
    worker.current = null;
    setStep('off');
    setDishes([]);
    setMessage(text);
  }

  function start() {
    const failed = 'Photo suggestions could not start. Check your connection, or type your food instead.';
    setMessage('');
    setStep('loading');
    try {
      const w = new Worker('/food-photo.js');
      worker.current = w;
      let ready = false;
      const fail = () => stop(ready ? 'Photo suggestions stopped. Turn them on again, or type your food instead.' : failed);
      w.onerror = fail;
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.unsupported) return stop('Photo suggestions do not work in this browser. Type your food instead.');
        if (data.failed) return fail();
        if (data.ready) {
          ready = true;
          setStep('ready');
          return;
        }
        const found = photoSuggestions(data.results ?? []);
        setDishes(found);
        setMessage(found.length ? '' : 'No clear match. Type your food instead.');
        setStep('ready');
      };
      w.postMessage({ init: true });
    } catch {
      stop(failed);
    }
  }

  async function look(file: File | undefined) {
    const w = worker.current;
    if (!file || !w) return;
    setDishes([]);
    setMessage('');
    setStep('reading');
    try {
      const image = await createImageBitmap(file, { resizeWidth: 512 });
      // Turned off while the photo was opening.
      if (worker.current !== w) return image.close();
      w.postMessage({ image }, [image]);
    } catch {
      if (worker.current !== w) return;
      setStep('ready');
      setMessage('This photo could not be opened. Try another one, or type your food instead.');
    }
  }

  const on = step === 'ready' || step === 'reading';
  return (
    <div className="flex flex-col items-start gap-3">
      <p className={hint}>
        Test feature. It downloads about 36 MB from this site if your browser has not kept the files: a food model of about 21 MB, and the image engine. Your browser may keep the files for next time, and clearing site data removes them. Your photo stays on this device. It knows only a few dishes, and it cannot see
        grams, oil or allergens.
      </p>
      {on ? (
        <>
          <label className="flex flex-col gap-2 text-[15px] font-medium">
            Food photo
            <input
              type="file"
              accept="image/*"
              disabled={step === 'reading'}
              className="min-h-11 max-w-full text-[15px] font-normal"
              onChange={(e) => {
                void look(e.target.files?.[0]);
                // So the same photo can be chosen again.
                e.target.value = '';
              }}
            />
          </label>
          <Button size="small" variant="light" onClick={() => stop('Photo suggestions are off.')}>
            Turn off photo suggestions
          </Button>
        </>
      ) : step === 'loading' ? (
        <Button size="small" variant="light" onClick={() => stop('Download stopped.')}>
          Cancel download
        </Button>
      ) : (
        <Button size="small" variant="ink" onClick={start}>
          Download and turn on (about 36 MB)
        </Button>
      )}
      <div role="status" className="flex flex-col items-start gap-2 empty:hidden">
        {step === 'loading' ? <p className="m-0 text-[15px]">Downloading. You can still type your food.</p> : null}
        {step === 'reading' ? <p className="m-0 text-[15px]">Looking at your photo.</p> : null}
        {message ? <p className="m-0 text-[15px]">{message}</p> : null}
        {dishes.length ? <p className="m-0 text-[15px]">These are weak guesses and can be wrong. Pick one only if it is your food. If not, type your food instead.</p> : null}
      </div>
      <div className="flex flex-wrap gap-2 empty:hidden">
        {dishes.map((dish) => (
          <Button key={dish} size="small" variant="light" onClick={() => onPick(dish)}>
            It is {dish}
          </Button>
        ))}
      </div>
    </div>
  );
}
