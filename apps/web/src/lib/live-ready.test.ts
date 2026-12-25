import { describe, expect, it } from 'vitest';
import { movements, type Point } from './form-check';
import { FIRST_HINT, HOLD_HINT, positionHint, readiness } from './live-ready';

type XY = [number, number];
// Each entry is a left and right landmark index, from the shoulders down.
const PAIRS = { S: [11, 12], E: [13, 14], W: [15, 16], H: [23, 24], K: [25, 26], A: [27, 28] } as const;
type Joint = keyof typeof PAIRS;
const TALL: Record<Joint, XY> = { S: [0.5, 0.2], E: [0.5, 0.33], W: [0.5, 0.45], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] };

/** A standing person. gap: how far apart the two sides sit in the picture; 0 is side on. */
function person(gap = 0, change: Partial<Record<Joint, XY>> = {}): Point[] {
  const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.1, visibility: 1 }));
  for (const [k, [l, r]] of Object.entries(PAIRS) as [Joint, readonly [number, number]][]) {
    const [x, y] = change[k] ?? TALL[k];
    p[l] = { x: x + gap / 2, y, visibility: 1 };
    p[r] = { x: x - gap / 2, y, visibility: 1 };
  }
  return p;
}
const hide = (pose: Point[], ...joints: Joint[]) => {
  const gone = new Set<number>(joints.flatMap((j) => [...PAIRS[j]]));
  return pose.map((p, i) => (gone.has(i) ? { ...p, visibility: 0.1 } : p));
};

/** Feed poses at 10 frames a second; returns the last answer. */
function feed(check: ReturnType<typeof readiness>, from: number, seconds: number, pose: (i: number) => Point[] | null) {
  let out = check(pose(0), from);
  for (let i = 1; i <= Math.round(seconds * 10); i++) out = check(pose(i), from + i / 10);
  return out;
}

describe('positioning hints', () => {
  it('asks for only the joints the movement reads', () => {
    const noFeet = hide(person(), 'A');
    expect(positionHint('squat', noFeet)).toBe('The camera cannot see your feet. Step back, or tilt the phone down.');
    expect(positionHint('jab', noFeet)).toBeNull();
    expect(positionHint('jab', hide(person(), 'E', 'W'))).toMatch(/elbows and hands/);
    expect(positionHint('squat', hide(person(), 'W'))).toBeNull();
  });

  it('one good side is enough, except for a guard', () => {
    const farHidden = (pose: Point[]) => pose.map((p, i) => (i % 2 === 0 && i > 10 ? { ...p, visibility: 0.1 } : p));
    expect(positionHint('squat', farHidden(person()))).toBeNull();
    expect(positionHint('stance-guard', person(0.25))).toBeNull();
    expect(positionHint('stance-guard', farHidden(person(0.25)))).toMatch(/cannot see/);
  });

  it('treats a joint guessed outside the picture as missing, and says which way to go', () => {
    expect(positionHint('squat', person(0, { A: [0.5, 1.1] }))).toMatch(/feet.*tilt the phone down/);
    expect(positionHint('squat', person(0, { S: [0.5, -0.1] }))).toMatch(/shoulders.*tilt the phone up/);
    expect(positionHint('squat', person(0, { A: [1.2, 0.9] }))).toMatch(/middle of the picture/);
    expect(positionHint('push-up', hide(person(), 'A'))).toMatch(/phone low/);
  });

  it('asks for the camera view the movement needs, in any picture shape', () => {
    expect(positionHint('deadlift', person(0.25))).toBe('Turn side on to the phone.');
    expect(positionHint('lead-hook', person())).toBe('Turn to face the phone.');
    // A squat reads from either side.
    expect(positionHint('squat', person(0.25))).toBeNull();
    // x is a share of the width: the same numbers are a narrower gap in a tall picture.
    expect(positionHint('deadlift', person(0.25), 9 / 16)).toBeNull();
  });

  it('asks a tiny figure to come closer', () => {
    expect(positionHint('squat', person(0, { S: [0.5, 0.45], H: [0.5, 0.5], K: [0.5, 0.54], A: [0.5, 0.58] }))).toBe('Come closer to the phone.');
  });

  it('has an answer for every movement when nobody is there', () => {
    for (const { id } of movements) expect(positionHint(id, null), id).toBe(FIRST_HINT);
  });
});

describe('steady readiness', () => {
  it('is ready only after a full second in view', () => {
    const check = readiness('squat');
    expect(feed(check, 0, 0.9, () => person())).toMatchObject({ ready: false, hint: HOLD_HINT });
    expect(check(person(), 1).ready).toBe(true);
  });

  it('waits while the person is still walking back', () => {
    const walk = (i: number) => person().map((p) => ({ ...p, x: p.x - 0.3 + i * 0.03 }));
    expect(feed(readiness('squat'), 0, 2, walk).ready).toBe(false);
  });

  it('forgives one dropped frame, but not a real gap', () => {
    const blink = readiness('squat');
    expect(feed(blink, 0, 1, (i) => (i === 5 ? null : person())).ready).toBe(true);
    const gap = readiness('squat');
    expect(feed(gap, 0, 1.2, (i) => (i >= 3 && i <= 7 ? null : person())).ready).toBe(false);
  });

  it('starts over when the camera stalls', () => {
    const check = readiness('squat');
    feed(check, 0, 0.5, () => person());
    expect(check(person(), 2).ready).toBe(false);
  });

  it('keeps the text still through a flicker, then names the problem', () => {
    const check = readiness('squat');
    feed(check, 0, 0.8, () => person());
    const feetGone = hide(person(), 'A');
    expect(feed(check, 0.9, 0.3, () => feetGone).hint).toBe(HOLD_HINT);
    expect(feed(check, 1.3, 0.6, () => feetGone).hint).toMatch(/feet/);
  });

  it('reports the position lost after a second, for a running countdown', () => {
    const check = readiness('squat');
    feed(check, 0, 1, () => person());
    expect(feed(check, 1.1, 0.5, () => null).lost).toBe(false);
    expect(feed(check, 1.7, 0.5, () => null).lost).toBe(true);
  });
});
