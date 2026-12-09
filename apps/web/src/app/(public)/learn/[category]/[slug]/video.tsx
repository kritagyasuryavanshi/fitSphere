'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatClock, loopEmbedUrl, type Position } from '@/lib/lesson-demo';

const origin = 'https://www.youtube-nocookie.com';

/**
 * The lesson demo. YouTube through youtube-nocookie, loaded only on tap, so no YouTube request runs before the person asks.
 * With a clip window it plays just the movement, muted, on a loop; key positions jump the clip to their moment and hold it.
 */
export function Video({ id, title, start, end, positions }: { id: string; title: string; start: number | null; end: number | null; positions: Position[] }) {
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const pending = useRef<number | null>(null);
  const clip = end != null;

  const send = useCallback((func: string, args: unknown[] = []) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'demo', channel: 'widget' }), origin);
  }, []);

  const hold = useCallback(
    (at: number) => {
      send('seekTo', [at, true]);
      send('pauseVideo');
      setPaused(true);
    },
    [send],
  );

  useEffect(() => {
    if (!on) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      let data: { event?: string; info?: unknown };
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      if (data.event === 'onReady' && pending.current != null) {
        hold(pending.current);
        pending.current = null;
      }
      const state = data.event === 'onStateChange' ? data.info : data.event === 'infoDelivery' ? (data.info as { playerState?: number } | null)?.playerState : undefined;
      // 0 is ended: the clip reached its end second, so go back to its start.
      if (state === 0 && clip) {
        send('seekTo', [start ?? 0, true]);
        send('playVideo');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [on, clip, start, send, hold]);

  const listen = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'demo', channel: 'widget' }), origin);

  const jump = (p: Position, i: number) => {
    if (p.at == null) return;
    setHeld(i);
    if (on) hold(p.at);
    else {
      pending.current = p.at;
      setOn(true);
    }
  };

  const src = clip ? loopEmbedUrl(id, start, end) : `${origin}/embed/${id}?autoplay=1&rel=0&enablejsapi=1${start ? `&start=${start}` : ''}`;

  return (
    <div className="flex flex-col gap-4">
      {on ? (
        <iframe
          ref={frame}
          src={src}
          onLoad={listen}
          title={`${title} video`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="aspect-video w-full border-0 bg-ink"
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-ink text-paper">
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-volt text-[24px] text-ink">
            ▶
          </span>
          <span className="text-[16px] font-medium">{clip ? 'Play the movement' : 'Play the video'}</span>
          <span className="text-[13px] text-faint">{clip ? `A ${end - (start ?? 0)}-second loop · loads from YouTube when you tap` : 'Loads from YouTube when you tap'}</span>
        </button>
      )}

      {on && clip ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              send(paused ? 'playVideo' : 'pauseVideo');
              setPaused(!paused);
              if (paused) setHeld(null);
            }}
            className="min-h-11 border border-line-strong px-4 text-[15px] font-medium rounded-xl"
          >
            {paused ? 'Play' : 'Pause'}
          </button>
          <button
            type="button"
            aria-pressed={slow}
            onClick={() => {
              send('setPlaybackRate', [slow ? 1 : 0.5]);
              setSlow(!slow);
            }}
            className={`min-h-11 border px-4 text-[15px] font-medium ${slow ? 'border-ink bg-ink text-paper' : 'border-line-strong'}`}
          >
            Slow motion
          </button>
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer" className="ml-auto text-[14px] text-muted underline underline-offset-4">
            Full video on YouTube
          </a>
        </div>
      ) : null}

      <PositionList positions={positions} held={held} onJump={jump} />
    </div>
  );
}

/** Key positions: cue cards, which jump the video to their moment when it has one. */
export function PositionList({ positions, held = null, onJump }: { positions: Position[]; held?: number | null; onJump?: (p: Position, i: number) => void }) {
  if (!positions.length) return null;
  const canJump = !!onJump && positions.some((p) => p.at != null);
  return (
    <section aria-labelledby="positions" className="flex flex-col gap-3">
      <h2 id="positions" className="m-0 text-[20px] font-medium">
        Key positions
      </h2>
      {canJump ? <p className="m-0 text-[14px] text-muted">Tap a position to hold the video at that moment.</p> : null}
      <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {positions.map((p, i) => {
          const body = (
            <>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="flex size-7 flex-none items-center justify-center rounded-full bg-ink text-[13px] text-paper">
                  {i + 1}
                </span>
                <span className="text-[16px] font-medium">{p.label}</span>
                {canJump && p.at != null ? <span className="ml-auto text-[13px] text-muted">{formatClock(p.at)}</span> : null}
              </span>
              {p.cue ? <span className="text-[15px] leading-[1.45]">{p.cue}</span> : null}
            </>
          );
          return (
            <li key={`${p.label}-${i}`}>
              {canJump && p.at != null ? (
                <button
                  type="button"
                  aria-pressed={held === i}
                  onClick={() => onJump(p, i)}
                  className={`flex h-full w-full flex-col gap-2 border p-4 text-left ${held === i ? 'border-ink bg-volt/30' : 'border-line-strong bg-paper'}`}
                >
                  {body}
                </button>
              ) : (
                <div className="flex h-full flex-col gap-2 border border-line-strong p-4 rounded-card">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
