'use client';

import { Button, buttonClass } from '@fitsphere/ui';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { MuscleGroup, MusclePart } from '@/lib/exercises';
import type { BodyMuscle, BodyView } from './body-view';
import { choose } from './choice';

const show = (muscle: string | null, part: string | null, layer: number | null) => {
  const q = new URLSearchParams({ ...(muscle && { muscle }), ...(part && { part }), ...(layer !== null && { layer: String(layer) }) }).toString();
  window.history.replaceState(null, '', q ? `?${q}` : window.location.pathname);
};
/** Shows what the URL picks. A link can leave the layer out, or name one where its muscle is already gone: then the muscle's own layer. */
const apply = (view: BodyView, { muscle, label, layer }: ReturnType<typeof choose>) => {
  const fits = layer !== null && (!(muscle || label) || view.shows(muscle, label, layer));
  const top = fits ? layer : view.layerOf(muscle, label);
  view.select(muscle, label);
  view.peel(top);
  if (top !== (layer ?? 0)) show(muscle, label, top);
};
const chip = (on: boolean) => `min-h-11 cursor-pointer rounded-pill px-4 text-[14px] font-medium ${on ? 'bg-ink text-paper' : 'border border-line-strong bg-paper text-ink hover:border-ink'}`;
const layers = ['Outer', 'Middle', 'Deep'];

// Said in place of "no exercises for this part alone", where that would mislead.
const notes: Record<string, string> = {
  'Achilles tendon': 'This is a tendon, not a muscle. It joins the calves to the heel, so these are calf exercises.',
  'Middle line of the abs': 'This is a band of tissue, not a muscle. It joins the left and right abs, so these are for the abs and obliques.',
  'IT band': 'This is a band of tissue, not a muscle, so no exercise trains it directly.',
  'Deep chest': 'This small muscle moves the shoulder blade, and chest exercises do not aim at it. These are for the chest muscles over it.',
};

export function BodyPicker({ groups, parts }: { groups: MuscleGroup[]; parts: Record<string, MusclePart> }) {
  // The muscle, its part and the layer live in the URL, so Back, a reload or a shared link returns to them.
  const query = useSearchParams();
  const { group, muscle: selected, label, own, layer: urlLayer } = choose(query, groups, parts);
  const layer = urlLayer ?? 0;
  // The part's own exercises when it has some, such as incline work for the upper chest, else its muscle's.
  const list = own ?? group;
  const title = label ?? group?.label;

  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BodyView | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'lost'>('loading');
  const latest = useRef({ query, layer, groups, parts });
  useEffect(() => {
    latest.current = { query, layer, groups, parts };
    if (view.current) apply(view.current, choose(query, groups, parts));
  }, [query, groups, parts, layer]);

  useEffect(() => {
    const stop = new AbortController();
    import('./body-view')
      .then(({ createBodyView }) => {
        const onPick = (m: BodyMuscle) => show(m.group, m.label, latest.current.layer);
        const onAlive = (alive: boolean) => {
          if (!stop.signal.aborted) setState(alive ? 'ready' : 'lost');
        };
        return stop.signal.aborted ? null : createBodyView(host.current!, onPick, onAlive, stop.signal);
      })
      .then((v) => {
        if (stop.signal.aborted) return v?.dispose();
        if (!v) return;
        view.current = v;
        // Next.js can bring this page back with its old state, so a new body starts from the latest choice.
        const { query, groups, parts } = latest.current;
        const now = choose(query, groups, parts);
        apply(v, now);
        v.face(now.side);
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
      // Next.js can bring this page back: no layer buttons until the body is there again.
      setState('loading');
    };
  }, []);

  // A button turns the body and takes layers away until the muscle can be seen.
  const pick = (muscle: string | null, name: string | null, from: MusclePart) => {
    show(muscle, name, view.current?.layerOf(muscle, name) ?? null);
    view.current?.face(from.side);
  };
  // A muscle that the new layer takes away is no longer picked.
  const peel = (to: number) => (view.current?.shows(selected, label, to) ? show(selected, label, to) : show(null, null, to));
  const inGroups = new Set(groups.flatMap((g) => g.parts));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
      <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
        <div className="relative h-[62svh] min-h-[380px] overflow-hidden rounded-panel bg-mist lg:h-[74svh]">
          <div ref={host} data-state={state} data-testid="body-3d" role="img" aria-label="3D body. The muscle buttons on this page list the same exercises." className="absolute inset-0" />
          {state !== 'ready' ? (
            <p role="status" className="absolute inset-0 m-0 flex items-center justify-center p-8 text-center text-[15px] text-muted">
              {state === 'loading' ? 'Loading the 3D body…' : `The 3D body ${state === 'lost' ? 'stopped' : 'did not load'}. Pick a muscle from the buttons instead.`}
            </p>
          ) : (
            <>
            <div role="group" aria-label="Muscle layer" className="absolute right-3 top-3 flex flex-col gap-1.5">
              {layers.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={i === layer}
                  onClick={() => peel(i)}
                  className={chip(i === layer)}
                >
                  {name}
                </button>
              ))}
            </div>
            {label ? <p className="pointer-events-none absolute left-4 top-4 m-0 max-w-[45%] text-[15px] font-semibold leading-tight">{label}</p> : null}
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
              <Button variant="light" size="small" onClick={() => view.current?.face('front')}>
                Front
              </Button>
              <Button variant="light" size="small" onClick={() => view.current?.face('back')}>
                Back
              </Button>
              {/* On a phone the exercises sit below the body, so a tap needs an answer here. */}
              {list ? (
                <a href="#muscle" aria-label={`${title}: see exercises`} className={`lg:hidden ${buttonClass({ size: 'small' })}`}>
                  {title} ↓
                </a>
              ) : null}
            </div>
            </>
          )}
        </div>
        <p className="m-0 text-[14px] text-muted">Drag to turn the body. Tap a muscle for its name and exercises. Middle and Deep take the outer muscles away.</p>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <section id="muscle" aria-live="polite" className="flex scroll-mt-20 flex-col gap-4 lg:min-h-[420px]">
          {list ? (
            <>
              <h2 className="m-0 font-display text-[36px] font-normal uppercase leading-none md:text-[48px]">{title}</h2>
              <p className="m-0 text-[16px] text-ink-soft">
                {label && group && label !== group.label ? `Part of: ${group.label}. ` : ''}
                {own || !label || label === group?.label ? 'Suggested exercises for this muscle. A coach has not checked them yet.' 
                  : (notes[label] ?? `We have no exercises for this part alone, so these are for the whole muscle: ${group?.label}.`)}
              </p>
              {group?.parts.length ? (
                <div role="group" aria-label={`Parts of: ${group.label}`} className="flex flex-wrap gap-2">
                  {group.parts.map((name) => (
                    <button key={name} type="button" aria-pressed={name === label} onClick={() => pick(group.muscle, name, parts[name]!)} className={chip(name === label)}>
                      {name}
                    </button>
                  ))}
                </div>
              ) : null}
              <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 sm:grid-cols-3">
                {list.top.map((e) => (
                  <li key={e.slug}>
                    <Link href={`/exercises/${e.slug}`} className="group flex flex-col gap-1">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-mist">
                        {/* unoptimized, as on the exercise list: outside photos would use up the image quota. */}
                        {e.image ? <Image src={e.image} alt="" fill unoptimized sizes="(min-width: 1024px) 16vw, 45vw" className="object-cover" /> : <span className="flex h-full items-center justify-center text-[14px] text-muted">No photo</span>}
                      </div>
                      <span className="mt-1.5 text-[15px] font-medium">{e.name}</span>
                      <span className="text-[14px] text-muted">{e.note}</span>
                      {e.main.length > 1 ? <span className="text-[14px] text-ink-soft">Mainly: {e.main.join(', ')}</span> : null}
                      {e.also.length ? <span className="text-[14px] text-ink-soft">Also works: {e.also.join(', ')}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
              {own && label && own.mainCount > own.top.length ? (
                <Link href={`/exercises?${new URLSearchParams({ muscle: label })}`} className="inline-flex min-h-11 items-center self-start text-[16px] font-semibold underline underline-offset-4">
                  See all {own.mainCount} for the {label.toLowerCase()}
                </Link>
              ) : null}
              {group?.helpers.length && !own ? (
                <p className="m-0 text-[15px] leading-[1.9]">
                  <span className="font-semibold">Also work the {group.label.toLowerCase()}, as a helper: </span>
                  {group.helpers.map((h, i) => (
                    <span key={h.slug}>
                      {i ? ', ' : ''}
                      <Link href={`/exercises/${h.slug}`} className="underline underline-offset-2">
                        {h.name}
                      </Link>
                    </span>
                  ))}
                </p>
              ) : null}
              {group ? (
                <Link href={`/exercises?${new URLSearchParams({ muscle: group.muscle })}`} className="inline-flex min-h-11 items-center self-start text-[16px] font-semibold underline underline-offset-4">
                  See all {group.allCount} that work the {group.label.toLowerCase()}, as the main muscle or a helper
                </Link>
              ) : null}
            </>
          ) : label ? (
            <>
              <h2 className="m-0 font-display text-[36px] font-normal uppercase leading-none md:text-[48px]">{label}</h2>
              <p className="m-0 text-[16px] text-ink-soft">{notes[label] ?? 'We have not matched any exercise to this muscle yet.'}</p>
            </>
          ) : (
            <p className="m-0 text-[18px] font-medium">Pick a muscle on the body, or from the list.</p>
          )}
        </section>

        <div role="group" aria-label="Muscles" className="flex flex-wrap gap-2 border-t border-line pt-5">
          {groups.map((g) => (
            <button key={g.muscle} type="button" aria-pressed={g.muscle === selected} onClick={() => pick(g.muscle, null, g)} className={chip(g.muscle === selected)}>
              {g.label}
            </button>
          ))}
          {Object.entries(parts).map(([name, p]) =>
            inGroups.has(name) ? null : (
              <button key={name} type="button" aria-pressed={name === label} onClick={() => pick(null, name, p)} className={chip(name === label)}>
                {name}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
