import { describe, expect, it } from 'vitest';
import { analyse, trimIdle, type Frame } from './form-check';
import { poorCoverage, recordedSetup, rateFor, targetFps } from './recorded-check';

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
