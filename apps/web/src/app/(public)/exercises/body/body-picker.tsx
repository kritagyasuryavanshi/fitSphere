'use client';

import { Button, buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { MuscleGroup } from '@/lib/exercises';
import type { BodyView } from './body-view';

const show = (muscle: string) => window.history.replaceState(null, '', `?${new URLSearchParams({ muscle })}`);

export function BodyPicker({ groups }: { groups: MuscleGroup[] }) {
  // The muscle lives in the URL, so Back from an exercise returns to it.
  const wanted = useSearchParams().get('muscle');
  const group = groups.find((g) => g.muscle === wanted) ?? null;
  const selected = group?.muscle ?? null;

  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BodyView | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    const stop = new AbortController();
    import('./body-view')
      .then(({ createBodyView }) => createBodyView(host.current!, Object.fromEntries(groups.map((g) => [g.muscle, g.label])), show, stop.signal))
      .then((v) => {
        if (stop.signal.aborted) return v?.dispose();
        view.current = v;
        setState('ready');
      })
      // No WebGL or no network: the muscle buttons still work.
      .catch(() => {
        if (!stop.signal.aborted) setState('failed');
      });
    return () => {
      stop.abort();
      view.current?.dispose();
      view.current = null;
    };
  }, [groups]);

  useEffect(() => {
    if (state === 'ready') view.current?.select(selected);
  }, [state, selected]);

  const pick = (g: MuscleGroup) => {
    show(g.muscle);
    view.current?.face(g.side);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
      <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
        <div className="relative h-[62svh] min-h-[380px] overflow-hidden rounded-panel bg-mist lg:h-[74svh]">
          <div ref={host} data-state={state} data-testid="body-3d" role="img" aria-label="3D body. The muscle buttons on this page do the same as a tap on the body." className="absolute inset-0" />
          {state !== 'ready' ? (
            <p role="status" className="absolute inset-0 m-0 flex items-center justify-center p-8 text-center text-[15px] text-muted">
              {state === 'loading' ? 'Loading the 3D body…' : 'The 3D body did not load. Pick a muscle from the buttons instead.'}
            </p>
          ) : (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
              <Button variant="light" size="small" onClick={() => view.current?.face('front')}>
                Front
              </Button>
              <Button variant="light" size="small" onClick={() => view.current?.face('back')}>
                Back
              </Button>
              {/* On a phone the exercises sit below the body, so a tap needs an answer here. */}
              {group ? (
                <a href="#muscle" aria-label={`${group.label}: see exercises`} className={`lg:hidden ${buttonClass({ size: 'small' })}`}>
                  {group.label} ↓
                </a>
              ) : null}
            </div>
          )}
        </div>
        <p className="m-0 text-[14px] text-muted">Drag to turn the body. Tap a muscle to see its exercises.</p>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <section id="muscle" aria-live="polite" className="flex scroll-mt-20 flex-col gap-4 lg:min-h-[420px]">
          {group ? (
            <>
              <h2 className="m-0 font-display text-[36px] font-normal uppercase leading-none md:text-[48px]">{group.label}</h2>
              <p className="m-0 text-[16px] text-ink-soft">
                {group.mainCount} exercises mainly work this muscle. Most also use others.
              </p>
              <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 sm:grid-cols-3">
                {group.top.map((e) => (
                  <li key={e.slug}>
                    <Link href={`/exercises/${e.slug}`} className="group flex flex-col gap-1">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-mist">
                        {/* unoptimized, as on the exercise list: outside photos would use up the image quota. */}
                        {e.image ? <Image src={e.image} alt="" fill unoptimized sizes="(min-width: 1024px) 16vw, 45vw" className="object-cover" /> : null}
                      </div>
                      <span className="mt-1.5 text-[15px] font-medium">{e.name}</span>
                      <span className="text-[14px] text-muted">{e.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/exercises?${new URLSearchParams({ muscle: group.muscle })}`} className="inline-flex min-h-11 items-center self-start text-[16px] font-semibold underline underline-offset-4">
                See all {group.allCount} that work it, as the main muscle or a helper
              </Link>
            </>
          ) : (
            <p className="m-0 text-[18px] font-medium">Pick a muscle on the body, or from the list.</p>
          )}
        </section>

        <div role="group" aria-label="Muscles" className="flex flex-wrap gap-2 border-t border-line pt-5">
          {groups.map((g) => (
            <button
              key={g.muscle}
              type="button"
              aria-pressed={g.muscle === selected}
              onClick={() => pick(g)}
              className={`min-h-11 cursor-pointer rounded-pill px-4 text-[14px] font-medium ${g.muscle === selected ? 'bg-ink text-paper' : 'border border-line-strong bg-paper text-ink hover:border-ink'}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
