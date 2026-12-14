'use client';

import { useRef, useState } from 'react';
import { PositionList } from '@/app/(public)/learn/[category]/[slug]/video';
import type { Position } from '@/lib/lesson-demo';

/** A video a coach uploaded. `item` is the lesson's id; the address checks who may watch. */
export function UploadedVideo({ item, title, positions = [] }: { item: string; title: string; positions?: Position[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const [held, setHeld] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      {failed ? (
        <p role="status" className="m-0 flex aspect-video w-full items-center justify-center rounded-card bg-mist p-6 text-center text-[16px] text-muted">
          This video does not play right now. Reload the page to try again.
        </p>
      ) : (
        <video
          ref={video}
          src={`/api/videos/${item}`}
          aria-label={`${title} video`}
          controls
          playsInline
          preload="metadata"
          onPlay={() => setHeld(null)}
          onError={() => setFailed(true)}
          className="max-h-[75vh] w-full rounded-card bg-ink"
        />
      )}
      <PositionList
        positions={positions}
        held={held}
        onJump={(p, i) => {
          if (p.at == null || !video.current) return;
          video.current.pause();
          video.current.currentTime = p.at;
          setHeld(i);
        }}
      />
    </div>
  );
}
