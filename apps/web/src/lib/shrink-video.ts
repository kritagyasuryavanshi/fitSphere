// Makes a phone's video small before it goes up: 720p H.264 in an MP4 that every phone plays, without the location and
// other details the phone stored in it. Runs in the browser; mediabunny loads only when a coach picks a file.

const MAX_SECONDS = 60;
const MAX_BYTES = 20_000_000;
const SHORT_SIDE = 720;
const BITRATE = 1_500_000;

export class VideoError extends Error {}

export const videoMessages: Record<string, string> = {
  not_video: 'We could not read this as a video. Pick another one.',
  too_long: 'This video is longer than 1 minute. Trim it in your phone’s photo app, then pick it again.',
  too_big: 'This video is too large. Pick a shorter one.',
  unsupported: 'This phone or browser cannot prepare the video. Update it, or use a YouTube link instead.',
};

/** What to change, or null when the video is already small enough to copy as it is. */
export function shrinkPlan(v: { width: number; height: number; codec: string | null; bytes: number; seconds: number }) {
  const short = Math.min(v.width, v.height);
  const bitrate = (v.bytes * 8) / Math.max(v.seconds, 1);
  if (v.codec === 'avc' && short <= SHORT_SIDE && bitrate <= BITRATE * 1.5) return null;
  if (short <= SHORT_SIDE) return {};
  return v.width < v.height ? { width: SHORT_SIDE } : { height: SHORT_SIDE };
}

export async function shrinkVideo(file: File, onProgress: (share: number) => void): Promise<{ blob: Blob; seconds: number }> {
  const m = await import('mediabunny');
  const input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null);
    if (!track) throw new VideoError('not_video');
    const length = await input.computeDuration();
    if (length >= MAX_SECONDS + 1) throw new VideoError('too_long');
    const seconds = Math.max(1, Math.round(length));
    const plan = shrinkPlan({ width: await track.getDisplayWidth(), height: await track.getDisplayHeight(), codec: await track.getCodec(), bytes: file.size, seconds });
    const target = new m.BufferTarget();
    const conversion = await m.Conversion.init({
      input,
      output: new m.Output({ format: new m.Mp4OutputFormat(), target }),
      tracks: 'primary',
      video: plan ? { ...plan, codec: 'avc', quality: new m.Quality({ bitrate: BITRATE }), forceTranscode: true } : {},
      // AAC, because iPhones play it. A phone's own sound is already AAC and is copied.
      audio: { codec: 'aac' },
      tags: {},
    });
    // The picture or the coach's voice would be missing: say so now instead of sending half a video.
    if (!conversion.isValid || conversion.discardedTracks.length) throw new VideoError('unsupported');
    conversion.onProgress = onProgress;
    await conversion.execute();
    const blob = new Blob([target.buffer!], { type: 'video/mp4' });
    if (blob.size > MAX_BYTES) throw new VideoError('too_big');
    return { blob, seconds };
  } finally {
    input.dispose();
  }
}
