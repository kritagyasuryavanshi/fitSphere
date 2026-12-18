import { inFrame, setupCheck, type Frame, type Movement, type Point } from './form-check';

export function recordedSetup(m: Movement, frames: Frame[], aspect: number) {
  // Ignore walk-in time but retain all timestamps for playback and stills.
  const start = frames.findIndex((f) => inFrame(m, f.pose));
  if (start < 0)
    return 'No clear full-body view found. Keep your head and feet in frame and try a shorter, well-lit clip.';
  return setupCheck(m, frames.slice(start), aspect);
}

export const targetFps = (m: Movement) =>
  ['jab', 'cross', 'lead-hook', 'kettlebell-swing'].includes(m) ? 20 : 10;
export function rateFor(ms: number, fps: number) {
  // Reserve time for decoding and UI. Slower devices trade elapsed time for coverage.
  return Math.max(0.25, Math.min(fps > 12 ? 1 : 1.5, 800 / (fps * Math.max(ms, 1))));
}

export function background(signal: AbortSignal, delegate?: 'GPU' | 'CPU') {
  if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap)
    throw Error('No bitmap transfer');
  const worker = new Worker(delegate ? '/form-pose.js?v=2' : '/form-pose.js');
  let cancel: (() => void) | undefined;
  const close = () => {
    cancel?.();
    worker.terminate();
    signal.removeEventListener('abort', close);
  };
  signal.addEventListener('abort', close, { once: true });
  function send(image?: ImageBitmap, ms?: number) {
    return new Promise<Point[] | null>((resolve, reject) => {
      signal.throwIfAborted();
      const fail = () => {
        clearTimeout(timer);
        cancel = undefined;
        reject(Error('Pose worker unavailable'));
      };
      const timer = setTimeout(fail, image ? 5000 : 15000);
      cancel = fail;
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }) => {
        if (data.failed) return fail();
        clearTimeout(timer);
        cancel = undefined;
        resolve(data.pose ?? null);
      };
      try {
        worker.postMessage(image ? { image, ms } : { init: true, delegate }, image ? [image] : []);
      } catch {
        image?.close();
        fail();
      }
    });
  }
  return { send, close };
}

export function adaptiveRate(cost: number, fps: number, limit: number) {
  return Math.max(0.25, Math.min(limit, fps > 12 ? 1 : 3, 800 / (fps * Math.max(cost, 1))));
}

// Test timestamps separately from landmark visibility. A decoder stall is not a framing problem.
export function missingVideo(frames: Frame[], end: number, fps: number) {
  const gap = fps > 12 ? 0.2 : 0.3;
  return !frames.length || end - frames[frames.length-1]!.t > 0.6 ||
    frames.length < end * fps * 0.9 ||
    frames.some((frame,i) => i > 0 && frame.t - frames[i-1]!.t > gap + 1e-6);
}

export function appleMobile(ua: string, touches: number) {
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && touches > 1);
}

export function playSamples(
  video: HTMLVideoElement,
  end: number,
  fps: number,
  signal: AbortSignal,
  sample: (t: number) => Promise<void>,
  tuning?: { from?: number; limit: number; monitor?: boolean },
) {
  return new Promise<void>((resolve, reject) => {
    let stopped = false,
      pending = false,
      ended = false,
      last = tuning?.from ?? 0,
      cost = 0,
      id = 0;
    let timer: ReturnType<typeof setTimeout>;
    const finish = (error?: unknown) => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      video.cancelVideoFrameCallback(id);
      video.removeEventListener('ended', onEnd);
      signal.removeEventListener('abort', abort);
      video.pause();
      video.playbackRate = 1;
      if (error) reject(error);
      else resolve();
    };
    const abort = () => finish(Error('Cancelled'));
    const onEnd = () => {
      ended = true;
      if (!pending) finish();
    };
    const watch = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(Error('Playback stalled')), tuning?.monitor ? 4000 : 8000);
    };
    let ceiling = tuning?.limit ?? 1;
    let anchor = last, count = 0;
    let next = last + 1 / fps;
    const tick: VideoFrameRequestCallback = (_, meta) => {
      if (stopped || ended) return;
      const t = meta.mediaTime;
      if (t > end) return onEnd();
      if (!tuning?.monitor) watch();
      id = video.requestVideoFrameCallback(tick);
      if (pending || t < next - 0.005 || t <= last) return;
      if (tuning?.monitor) {
        if (t - last > 0.65) return finish(Error('Video skipped frames'));
        // Inference speed alone misses decoder and display callback bottlenecks.
        if (++count >= 10) {
          const lag = (t-anchor)*fps - count;
          if (lag > 0.85) ceiling = Math.max(0.75, ceiling * 0.8);
          else if (lag < 0.35) ceiling = Math.min(tuning.limit, ceiling + 0.2);
          count=0;
          anchor=t;
        }
        watch();
      }
      pending = true;
      last = t;
      next = Math.max(next + 1 / fps, t + 0.5 / fps);
      const start = performance.now();
      sample(t)
        .then(() => {
          if (stopped) return;
          pending = false;
          if (ended) return finish();
          const elapsed = performance.now() - start;
          cost = tuning
            ? Math.max(elapsed, cost * 0.85 + elapsed * 0.15)
            : cost
              ? cost * 0.75 + elapsed * 0.25
              : elapsed;
          const rate = tuning ? adaptiveRate(cost, fps, ceiling) : rateFor(cost, fps);
          if (Math.abs(rate - video.playbackRate) > 0.12) video.playbackRate = rate;
        })
        .catch(finish);
    };
    signal.addEventListener('abort', abort, { once: true });
    video.addEventListener('ended', onEnd);
    watch();
    id = video.requestVideoFrameCallback(tick);
    if (tuning) video.playbackRate = Math.min(1, tuning.limit);
    video.play().catch(finish);
  });
}

// A missing middle section can conceal an entire rep, even when the average looks good.
export function poorCoverage(m: Movement, frames: Frame[], duration: number) {
  const fast = targetFps(m) > 10;
  const visible = frames.filter((f) => inFrame(m, f.pose));
  if (!visible.length || duration - (frames.at(-1)?.t ?? 0) > 0.6) return true;
  const span = visible.at(-1)!.t - visible[0]!.t;
  return (
    span < 0.25 ||
    visible.length < span * (fast ? 10 : 7) ||
    visible.some((f, i) => i > 0 && f.t - visible[i - 1]!.t > (fast ? 0.2 : 0.3) + 1e-6)
  );
}
