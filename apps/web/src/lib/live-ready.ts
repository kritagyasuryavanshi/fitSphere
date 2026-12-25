// Before a live set: can the camera hold a steady view of the joints this movement needs, and if not, what should the person do?
// It only decides when the countdown may start. The rules, thresholds and scores stay in form-check.ts.
import { type JointKey, jointsOf, type Movement, movements, type Point } from './form-check';

type Side = 'left' | 'right';

const SURE = 0.5; // the same visibility cut-off the rules use
const STEADY = 1; // seconds every joint must stay in view, and nearly still
const DRIFT = 0.08; // how far a joint may move in that time, as a share of the picture's height
const BLINK = 0.25; // seconds a joint may drop out without starting over
const STALL = 0.5; // seconds between frames that break a steady view
const SETTLE = 0.5; // seconds a hint must hold before it replaces the last one, so the text does not flicker
const LOST = 1; // seconds out of position that send a countdown back to positioning
const TINY = 0.08; // shoulder to hip, as a share of the picture's height

const PART: Record<JointKey, string> = { S: 'shoulders', E: 'elbows', W: 'hands', H: 'hips', K: 'knees', A: 'feet' };
const FLOOR: Movement[] = ['push-up', 'plank', 'glute-bridge'];

export const FIRST_HINT = 'Step into view. The camera cannot see you yet.';
export const HOLD_HINT = 'Good. Hold still.';

const inPicture = (p: Point) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

/** The side that shows the most of what the movement needs, and what is still missing. A guard is read from both sides at once. */
function view(m: Movement, pose: Point[], prefer?: Side): { side: Side; missing: { key: JointKey; point: Point }[] } {
  const missing = (side: Side) => jointsOf(m, pose, side).filter(({ point }) => (point.visibility ?? 1) < SURE || !inPicture(point));
  const left = missing('left');
  const right = missing('right');
  if (m === 'stance-guard') return { side: 'left', missing: [...left, ...right] };
  // Stay on the side already being watched while it is good, so a flicker on the other one does not start over.
  if (prefer === 'right' && !right.length) return { side: 'right', missing: right };
  return left.length <= right.length ? { side: 'left', missing: left } : { side: 'right', missing: right };
}

const list = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** What to change so the camera can read this movement, in one short instruction; null when the position is good. */
export function positionHint(m: Movement, pose: Point[] | null, aspect = 1): string | null {
  if (!pose) return FIRST_HINT;
  const { missing } = view(m, pose);
  if (missing.length) {
    const parts = [...new Set(missing.map(({ key }) => PART[key]))];
    const out = (test: (p: Point) => boolean) => missing.some(({ point }) => test(point));
    const fix = FLOOR.includes(m)
      ? 'Put the phone low and further away.'
      : out((p) => p.x < 0 || p.x > 1)
        ? 'Move to the middle of the picture.'
        : out((p) => p.y < 0)
          ? 'Step back, or tilt the phone up.'
          : missing.some(({ key }) => key === 'K' || key === 'A')
            ? 'Step back, or tilt the phone down.'
            : 'Step back, and turn so they are not hidden.';
    return `The camera cannot see your ${list(parts)}. ${fix}`;
  }
  const [ls, rs, lh, rh] = [pose[11]!, pose[12]!, pose[23]!, pose[24]!];
  const torso = Math.hypot((ls.x - lh.x) * aspect, ls.y - lh.y) || 1e-6;
  if ((lh.visibility ?? 1) >= SURE && (rh.visibility ?? 1) >= SURE && torso < TINY) return 'Come closer to the phone.';
  // The same plain cases the check after the set refuses (setupCheck), caught before the set instead.
  const info = movements.find((x) => x.id === m)!;
  if (info.anyView) return null;
  const gap = Math.abs((ls.x - rs.x) * aspect) / torso;
  if (info.camera === 'side' && gap > 0.6) return 'Turn side on to the phone.';
  if (info.camera === 'front' && gap < 0.2) return 'Turn to face the phone.';
  return null;
}

/**
 * Feed it every frame. ready: the needed joints have been in view and nearly still for a second. hint: what to show now. lost: out
 * of position for long enough that a running countdown should stop.
 */
export function readiness(m: Movement) {
  let anchor: { side: Side; t: number; points: Point[]; frames: number } | null = null;
  let lastT: number | undefined;
  let lastGood = 0;
  let shown = FIRST_HINT;
  let next = FIRST_HINT;
  let since = 0;
  return (pose: Point[] | null, t: number, aspect = 1): { ready: boolean; hint: string; lost: boolean } => {
    if (lastT === undefined) lastGood = t;
    else if (t - lastT > STALL) anchor = null;
    lastT = t;
    const problem = positionHint(m, pose, aspect);
    let ready = false;
    if (problem || !pose) {
      if (anchor && t - lastGood <= BLINK) return { ready, hint: shown, lost: false };
      anchor = null;
    } else {
      lastGood = t;
      const { side } = view(m, pose, anchor?.side);
      const points = jointsOf(m, pose, side).map((j) => j.point);
      const still = anchor?.side === side && points.every((p, i) => Math.hypot((p.x - anchor!.points[i]!.x) * aspect, p.y - anchor!.points[i]!.y) <= DRIFT);
      if (anchor && still) anchor.frames++;
      else anchor = { side, t, points, frames: 1 };
      ready = t - anchor.t >= STEADY - 1e-6 && anchor.frames >= 3;
    }
    const now = problem ?? HOLD_HINT;
    if (now !== next) {
      next = now;
      since = t;
    }
    if (t - since >= SETTLE) shown = next;
    return { ready, hint: shown, lost: !!problem && t - lastGood >= LOST };
  };
}
