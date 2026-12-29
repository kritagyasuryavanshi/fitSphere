import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyse, trimIdle, type Frame } from './form-check';
import { missingVideo, playSamples, poorCoverage, readClip, recordedSetup, rateFor, seek, seekSamples, targetFps } from './recorded-check';

// The parts of a video element the sampler uses. Playback presents only the listed times; seeking works unless told otherwise.
class FakeVideo extends EventTarget {
  seeking = false;
  readyState = 4;
  playbackRate = 1;
  seeks: number[] = [];
  plays = 0;
  answers = true;
  private at = 0;
  private callback?: VideoFrameRequestCallback;
  constructor(
    private presented: number[] = [],
    private finishes = false,
  ) {
    super();
  }
  get currentTime() {
    return this.at;
  }
  set currentTime(t: number) {
    this.at = t;
    this.seeking = true;
    this.seeks.push(t);
    if (this.answers) queueMicrotask(() => this.settle());
  }
  settle() {
    this.seeking = false;
    this.dispatchEvent(new Event('seeked'));
  }
  requestVideoFrameCallback(callback: VideoFrameRequestCallback) {
    this.callback = callback;
    return 1;
  }
  cancelVideoFrameCallback() {
    this.callback = undefined;
  }
  pause() {}
  async play() {
    this.plays++;
    void (async () => {
      for (const t of this.presented) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        this.at = t;
        this.callback?.(0, { mediaTime: t } as VideoFrameCallbackMetadata);
      }
      if (this.finishes) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        this.dispatchEvent(new Event('ended'));
      }
    })();
  }
}
const asVideo = (v: FakeVideo) => v as unknown as HTMLVideoElement;
const END = 9.27;
const grid = Array.from({ length: 93 }, (_, i) => i / 10);

/** The checker's wiring, with the pose model left out. */
function check(video: FakeVideo, { signal = new AbortController().signal, hidden = (): boolean => false } = {}) {
  const out: Frame[] = [];
  const errors: string[] = [];
  const v = asVideo(video);
  const read = async (t: number) => void out.push({ t, pose: null });
  const first = async () => {
    if (!(await seek(v, 0, signal))) throw Error('First frame unavailable');
    await read(0);
  };
  const result = readClip({
    signal,
    seekOnly: false,
    hidden,
    play: async () => {
      await first();
      await playSamples(v, END, 10, signal, read, { limit: 2, monitor: true });
    },
    seekAll: async () => {
      await first();
      await seekSamples(END, 10, signal, (t) => seek(v, t, signal), read, hidden);
    },
    incomplete: () => missingVideo(out, END, 10),
    reset: async (error) => {
      errors.push((error as Error).message);
      out.length = 0;
    },
  });
  return { result, out, errors };
}

describe('Reading frame by frame when playback loses frames', () => {
  afterEach(() => void vi.useRealTimers());

  it('keeps a complete playback pass and never seeks through it', async () => {
    const video = new FakeVideo(grid.slice(1), true);
    const { result, out, errors } = check(video);
    expect(await result).toBe(false);
    expect(errors).toEqual([]);
    expect(out).toHaveLength(93);
    expect(video.seeks).toEqual([]);
  });

  it.each([
    ['a jump in the presented frames', [0.1, 0.2, 1.5], false, 'Video skipped frames'],
    ['an early end after 7 frames', [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], true, 'Incomplete frame sequence'],
  ])('reads every sample again after %s', async (_, presented, finishes, reason) => {
    const video = new FakeVideo(presented, finishes);
    const { result, out, errors } = check(video);
    expect(await result).toBe(true);
    expect(errors).toEqual([reason]);
    expect(video.plays).toBe(1);
    // Nothing from the failed pass is left, and the times are the full sampling grid.
    expect(out.map((f) => f.t)).toEqual(grid);
    expect(missingVideo(out, END, 10)).toBe(false);
  });

  it('reads by seeking after playback stalls', async () => {
    vi.useFakeTimers();
    const { result, out, errors } = check(new FakeVideo());
    await vi.advanceTimersByTimeAsync(4000);
    expect(await result).toBe(true);
    expect(errors).toEqual(['Playback stalled']);
    expect(out.map((f) => f.t)).toEqual(grid);
  });

  it('does not retry on a hidden page', async () => {
    const video = new FakeVideo([0.1, 1.5]);
    const { result, errors } = check(video, { hidden: () => true });
    await expect(result).rejects.toThrow('Video skipped frames');
    expect(errors).toEqual([]);
  });

  it('gives up when the frame-by-frame pass fails too', async () => {
    const seekAll = vi.fn().mockRejectedValue(Error('Video seeking failed'));
    const reset = vi.fn().mockResolvedValue(undefined);
    const pass = { signal: new AbortController().signal, seekOnly: false, play: () => Promise.reject(Error('Playback stalled')), seekAll, incomplete: () => false, hidden: () => false, reset };
    await expect(readClip(pass)).rejects.toThrow('Video seeking failed');
    expect(seekAll).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('does not retry after a cancel', async () => {
    const controller = new AbortController();
    const reset = vi.fn();
    const seekAll = vi.fn();
    const play = async () => {
      controller.abort();
      throw Error('Cancelled');
    };
    await expect(readClip({ signal: controller.signal, seekOnly: false, play, seekAll, incomplete: () => false, hidden: () => false, reset })).rejects.toThrow();
    expect(reset).not.toHaveBeenCalled();
    expect(seekAll).not.toHaveBeenCalled();
  });

  it('keeps the higher sampling rate of fast movements', async () => {
    const times: number[] = [];
    await seekSamples(1, 20, new AbortController().signal, async () => true, async (t) => void times.push(t));
    expect(times).toEqual(Array.from({ length: 19 }, (_, i) => (i + 1) / 20));
  });

  it('refuses failed seeks that would leave too few frames', async () => {
    const { signal } = new AbortController();
    const read = vi.fn().mockResolvedValue(undefined);
    await expect(seekSamples(END, 10, signal, async () => false, read)).rejects.toThrow('Video seeking failed');
    expect(read).not.toHaveBeenCalled();
    let n = 0;
    await expect(seekSamples(END, 10, signal, async () => ++n % 2 === 0, read)).rejects.toThrow('Video seeking failed');
    expect(n).toBeLessThan(30);
  });

  it('stops part-way when cancelled, hidden or out of time', async () => {
    const run = (stop: () => void, signal: AbortSignal, hidden = () => false) => {
      let n = 0;
      return seekSamples(END, 10, signal, async () => true, async () => {
        if (++n === 5) stop();
        if (n > 5) throw Error('Read past the stop');
      }, hidden);
    };
    const controller = new AbortController();
    await expect(run(() => controller.abort(), controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    let away = false;
    await expect(run(() => (away = true), new AbortController().signal, () => away)).rejects.toThrow('Page hidden');
    vi.useFakeTimers();
    await expect(run(() => vi.advanceTimersByTime(80000), new AbortController().signal)).rejects.toThrow('Video seeking failed');
  });

  it('ends a seek on cancel or timeout, and ignores an older seeked event', async () => {
    vi.useFakeTimers();
    const video = new FakeVideo();
    video.answers = false;
    const controller = new AbortController();
    const cancelled = seek(asVideo(video), 1, controller.signal);
    controller.abort();
    expect(await cancelled).toBe(false);

    const slow = seek(asVideo(video), 2);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await slow).toBe(false);

    let settled = false;
    const next = seek(asVideo(video), 3).then((ok) => ((settled = true), ok));
    video.dispatchEvent(new Event('seeked'));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    video.settle();
    expect(await next).toBe(true);
  });
});

describe('Recorded video on phones', () => {
  it('keeps five squats and original video times after a delayed entrance', () => {
    const fps = targetFps('squat');
    const frames: Frame[] = Array.from({ length: 39 * fps }, (_, index) => {
      const t = index / fps;
      if (t < 3.2) return { t, pose: null };
      const pose = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
      const a = t - 5;
      const u = a < 0 || a >= 30 ? 0 : Math.max(0, 1 - Math.abs((a % 6) - 2) / 1.5);
      for (const i of [0, 1]) {
        pose[11 + i]!.y = 0.2 + 0.25 * u;
        pose[23 + i]!.y = 0.5 + 0.2 * u;
        pose[23 + i]!.x = 0.5 - 0.1 * u;
        pose[25 + i]!.y = 0.7;
        pose[25 + i]!.x = 0.5 + 0.1 * u;
        pose[27 + i]!.y = 0.9;
      }
      return { t, pose };
    });
    expect(recordedSetup('squat', frames, 1)).toBeNull();
    expect(poorCoverage('squat', frames, 39)).toBe(false);
    expect(
      poorCoverage(
        'squat',
        frames.filter((f) => f.t < 10 || f.t > 12),
        39,
      ),
    ).toBe(true);
    expect(
      poorCoverage(
        'squat',
        frames.map((f) => (f.t > 10 && f.t < 12 ? { ...f, pose: null } : f)),
        39,
      ),
    ).toBe(true);
    const kept = trimIdle('squat', frames);
    expect(kept[0]?.t).toBe(3.2);
    expect(analyse('squat', kept)).toMatchObject({ reps: 5 });
  });
  it('reports an absent subject', () =>
    expect(recordedSetup('squat', [{ t: 0, pose: null }], 1)).toMatch(/full-body/));
  it('reserves extra samples for fast movements', () =>
    expect(targetFps('jab')).toBeGreaterThan(targetFps('squat')));
  it('reduces playback rate on slow inference', () => {
    expect(rateFor(100, 10)).toBeLessThan(1);
    expect(rateFor(12, 10)).toBe(1.5);
    expect(rateFor(12, 20)).toBe(1);
  });
});
