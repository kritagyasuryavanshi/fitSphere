import { recover, recheckWindows, winner } from './adaptive-video';
import type { SamplingAudit } from './form-check';
import { adaptiveRate, appleMobile, missingVideo } from './recorded-check';
import { it, expect } from 'vitest';
import { analyse, trimIdle, type Frame } from './form-check';
import { poorCoverage, targetFps } from './recorded-check';
it('separates lost sampling from lost visibility on the last two reps', () => {
  const fps = targetFps('squat');
  const frames: Frame[] = Array.from({ length: 39 * fps }, (_, index) => {
    const t = index / fps;
    if (t < 1.2) return { t, pose: null };
    const pose = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
    const a = t - 2;
    const u = a < 0 || a >= 36 ? 0 : Math.max(0, 1 - Math.abs((a % 6) - 2) / 1.5);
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

  const late = (f: Frame) => f.t >= 26 && f.t < 38;
  const skip = (f: Frame) => late(f) && Math.round(f.t * 10) % 3 === 0;
  const sparse = frames.filter((f) => !skip(f));
  const hidden = frames.map((f) => (skip(f) ? { ...f, pose: null } : f));

  for (const [item, reason] of [
    [sparse, 'sampling'],
    [hidden, 'tracking'],
  ] as const) {
    const first: SamplingAudit = { step: 0, windows: [] };
    const before = analyse('squat', trimIdle('squat', item), 1, first);
    expect(before).toMatchObject({ reps: 4, unclear: [5, 6] });
    expect(first.windows.slice(-2).map((w) => w.reason)).toEqual([reason, reason]);
    expect(poorCoverage('squat', item, 39)).toBe(false);
    const ranges = recheckWindows(first, 39);
    expect(ranges.length).toBe(2);
    const fresh = frames.filter((f) => ranges.some((w) => f.t >= w.start && f.t <= w.stop));
    const retry = (data: Frame[]) => recover('squat', item, 1, 39, first, before, data);
    expect(retry(fresh)?.report).toMatchObject({ reps: 6, unclear: [] });
    expect(retry(fresh)?.recovered).toEqual([5, 6]);
    expect(retry(fresh.map((f) => ({ ...f, pose: null })))).toBeUndefined();
    expect(retry(fresh.map((f) => ({ ...f, t: f.t + 0.5 })))).toBeUndefined();
    expect(retry(fresh.filter((f) => f.t < 28))).toBeUndefined();
    expect(retry(item)).toBeUndefined();
  }
});
it('uses speed headroom while protecting fast movements', () => {
  expect(adaptiveRate(20, 10, 2)).toBe(2);
  expect(adaptiveRate(20, 20, 2)).toBe(1);
  expect(adaptiveRate(100, 10, 2)).toBeLessThan(1);
  expect(winner(20, 19)).toBe('CPU');
  expect(winner(60, 20)).toBe('GPU');
  expect(winner(Infinity, 20)).toBe('GPU');
});

it('skips GPU probes for iPhone Safari and desktop-mode iPad', () => {
  expect(appleMobile('iPhone', 5)).toBe(true);
  expect(appleMobile('Macintosh', 5)).toBe(true);
  expect(appleMobile('Macintosh', 0)).toBe(false);
  expect(appleMobile('Windows', 10)).toBe(false);
});
it('separates lost video timestamps from pose visibility', () => {
  const frames = Array.from({length:393}, (_,i) => ({t:i/10,pose:null}));
  expect(missingVideo(frames,39.3,10)).toBe(false);
  expect(missingVideo([frames[0]!,frames[392]!],39.3,10)).toBe(true);
  expect(missingVideo(frames.slice(0,-10),39.3,10)).toBe(true);
  expect(missingVideo(frames.filter((_,i)=>i<100||i>105),39.3,10)).toBe(true);
});
it('allows fast playback only when inference fits the sampling budget', () => {
  expect(adaptiveRate(20,10,3)).toBe(3);
  expect(adaptiveRate(50,10,3)).toBe(1.6);
  expect(adaptiveRate(20,20,3)).toBe(1);
});
