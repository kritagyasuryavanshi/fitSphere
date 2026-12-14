'use client';

import { Button, Input } from '@fitsphere/ui';
import { useEffect, useRef, useState } from 'react';
import { startUpload } from '@/app/(coach)/coach/lessons/actions';
import { FieldError } from '@/app/welcome/fields';
import { youtubeId } from '@/lib/lesson-draft';
import { shrinkVideo, VideoError, videoMessages } from '@/lib/shrink-video';
import { useHydrated } from '@/lib/use-hydrated';

/** Sends the file to storage. XMLHttpRequest, because fetch cannot report how much has gone up. */
function send(url: string, blob: Blob, onProgress: (share: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload answered ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('upload failed'));
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', 'video/mp4');
    xhr.send(blob);
  });
}

type Props = {
  /** Uploads are set up on this site. */
  uploads: boolean;
  upload: string | null;
  onUpload: (id: string | null) => void;
  link: string;
  onLink: (link: string) => void;
  /** The address of a video saved before. */
  saved?: string;
  error?: string;
  /** Save must wait while a video is on its way. */
  onBusy: (busy: boolean) => void;
};

/** A video from the phone, or a YouTube link. Sends `upload` and `video` with the form. */
export function VideoField({ uploads, upload, onUpload, link, onLink, saved, error, onBusy }: Props) {
  const hydrated = useHydrated();
  const file = useRef<HTMLInputElement>(null);
  const [work, setWork] = useState<{ label: string; share: number } | null>(null);
  const [problem, setProblem] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const pick = async (picked: File) => {
    setProblem('');
    onBusy(true);
    setWork({ label: 'Making the video smaller', share: 0 });
    try {
      const { blob, seconds } = await shrinkVideo(picked, (share) => setWork({ label: 'Making the video smaller', share }));
      setWork({ label: 'Uploading', share: 0 });
      const started = await startUpload(blob.size, seconds);
      if ('error' in started) return setProblem(started.error);
      await send(started.url, blob, (share) => setWork({ label: 'Uploading', share }));
      setPreview(URL.createObjectURL(blob));
      onUpload(started.id);
    } catch (e) {
      if (!(e instanceof VideoError)) console.error('video upload failed', e);
      setProblem(e instanceof VideoError ? videoMessages[e.message]! : 'The video did not upload. Check your connection and try again.');
    } finally {
      setWork(null);
      onBusy(false);
    }
  };

  const percent = work ? Math.round(work.share * 100) : 0;
  const videoId = link.trim() ? youtubeId(link) : null;
  return (
    <div className="flex flex-col gap-4">
      <input type="hidden" name="upload" value={upload ?? ''} />
      {uploads || upload ? (
        <div className="flex flex-col items-start gap-3 rounded-panel bg-mist p-5">
          <h2 className="m-0 text-[17px] font-medium">Video from your phone</h2>
          {upload ? (
            <video src={preview || saved} controls playsInline preload="metadata" aria-label="Your video" className="max-h-[420px] w-full rounded-card bg-ink" />
          ) : (
            <p className="m-0 text-[14px] text-muted">Up to 1 minute. We make it smaller first, so it uses little data.</p>
          )}
          <input
            ref={file}
            type="file"
            accept="video/*"
            aria-label="Choose a video"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              // Picking the same file again must count as a change.
              e.target.value = '';
              if (picked) void pick(picked);
            }}
          />
          {work ? (
            <div className="flex w-full flex-col gap-2">
              <p className="m-0 text-[15px] font-medium">
                {work.label}: {percent}%. Keep this page open.
              </p>
              <progress aria-label={work.label} max={100} value={percent} className="h-2 w-full accent-ink" />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              {uploads ? (
                <Button type="button" variant={upload ? 'light' : undefined} disabled={!hydrated} onClick={() => file.current?.click()}>
                  {upload ? 'Change the video' : 'Add a video'}
                </Button>
              ) : null}
              {upload ? (
                <button type="button" onClick={() => onUpload(null)} className="min-h-11 text-[15px] underline underline-offset-4">
                  Remove the video
                </button>
              ) : null}
            </div>
          )}
          <p role="status" className="m-0 text-[14px] font-medium text-success empty:hidden">
            {upload && preview && !work ? 'Video uploaded.' : ''}
          </p>
          {problem ? <FieldError id="upload-error">{problem}</FieldError> : null}
        </div>
      ) : null}
      {upload ? (
        <>
          <input type="hidden" name="video" value="" />
          {error ? <FieldError id="video-error">{error}</FieldError> : null}
        </>
      ) : (
        <div className="flex flex-col gap-1">
          <Input label={uploads ? 'Or a YouTube video link' : 'YouTube video link'} name="video" value={link} onChange={(e) => onLink(e.target.value)} placeholder="https://youtu.be/…" error={error} />
          {link.trim() && !error ? (
            videoId ? (
              <span className="text-[14px] font-medium text-success">Video found</span>
            ) : (
              <FieldError id="video-hint">This is not a YouTube link. Paste the link from the Share button.</FieldError>
            )
          ) : null}
        </div>
      )}
    </div>
  );
}
