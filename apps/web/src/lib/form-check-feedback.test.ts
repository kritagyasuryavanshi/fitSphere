import { describe, expect, it } from 'vitest';
import { movements, type Finding, type Report, type RepResult } from './form-check';
import { attemptOf, canAdvise, compareAttempts, coverage, failureText, limitsOf, priority, rawChecks, setupCues, timeline, viewOf } from './form-check-feedback';

type Scored = Exclude<Report, { error: string }>;

const infoOf = (id: string) => movements.find((m) => m.id === id)!;
const squat = infoOf('squat');
const uncalibrated = { ...squat, calibrated: false };

const rep = (n: number, faults: string[] = [], angle = 80, best?: true): RepResult => ({
  n, t: n * 3 + 1, from: n * 3, to: n * 3 + 2, angle, phases: [1, 1], faults,
  notes: faults.map((label) => ({ label, moment: 'Bottom', text: 'short', t: n * 3 + 1 })),
  ...(best ? { best } : {}),
});
const good = (label: string): Finding => ({ ok: true, text: `${label}: fine.` });
const bad = (label: string, reps: number[]): Finding => ({ ok: false, text: `${label}: short.`, t: 1, reps, tip: 'Slow down.' });
const report = (over: Partial<Scored> = {}): Scored => ({
  reps: 3, good: 2, joint: 'Knee', phaseNames: ['Down', 'Up'],
  perRep: [rep(1, [], 85), rep(2, [], 78, true), rep(3, ['Depth'], 110)],
  findings: [bad('Depth', [3]), good('Chest'), good('Tempo'), good('Consistency')],
  unclear: [], frames: { seen: 95, total: 100 }, ...over,
});
const limited = { frames: { seen: 65, total: 100 } };
// Partly clear, but too noisy to advise: frames missing, or a rep the camera did not see.
const noisy: Partial<Scored>[] = [{ frames: { seen: 80, total: 100 } }, { unclear: [4] }];

describe('setup cues', () => {
  it('gives every movement its own cues', () => {
    const all = movements.map((m) => setupCues[m.id]);
    for (const cues of all) expect(cues.length).toBeGreaterThanOrEqual(2);
    expect(new Set(all.map((c) => c.join())).size).toBe(movements.length);
  });
});

describe('tracking coverage', () => {
  it('is clear only with most frames seen, no unclear rep and 2 or more reps', () => {
    expect(coverage(report())).toBe('clear');
    expect(coverage(report({ unclear: [4] }))).toBe('partial');
    expect(coverage(report({ frames: { seen: 80, total: 100 } }))).toBe('partial');
    expect(coverage(report({ reps: 1, perRep: [rep(1)] }))).toBe('partial');
  });

  it('is limited when many frames are missing or as many reps are unclear as judged', () => {
    expect(coverage(report(limited))).toBe('limited');
    expect(coverage(report({ unclear: [4, 5, 6] }))).toBe('limited');
  });

  it('names checks that did not run instead of passing them silently', () => {
    const jab = infoOf('jab');
    expect(limitsOf(squat, report())).toContain('Not checked: Knees (needs a view closer to the front).');
    expect(limitsOf(jab, report({ findings: [good('Extension'), good('Consistency')] }))).toContain('Not checked: Rear hand (not clearly visible to the camera).');
    const one = limitsOf(squat, report({ reps: 1, findings: [good('Depth')] }));
    expect(one).toContain('Not checked: Consistency (needs 2 or more clear reps).');
    expect(one).toContain('Not checked: Chest (no result in this clip).');
  });

  it('says when a movement is not calibrated', () => {
    const says = (info: typeof squat) => limitsOf(info, report()).some((l) => /^Diagnostic only: .*not been calibrated/.test(l));
    expect(says(squat)).toBe(false);
    expect(says(uncalibrated)).toBe(true);
  });
});

describe('when the page may advise', () => {
  it('needs a calibrated movement and an adequate view', () => {
    expect(canAdvise(squat, report())).toBe(true);
    expect(canAdvise(uncalibrated, report())).toBe(false);
    for (const over of [limited, ...noisy, { frames: { seen: 0, total: 0 } }]) expect(canAdvise(squat, report(over))).toBe(false);
  });

  it('still advises on one clear rep: short is not noisy', () => {
    const one = report({ reps: 1, perRep: [rep(1, ['Depth'])], findings: [bad('Depth', [1])] });
    expect(coverage(one)).toBe('partial');
    expect(priority(squat, one)?.text).toMatch(/^Depth/);
  });

  it('never tells anyone to use a result that cannot advise', () => {
    const short = report({ reps: 1, perRep: [rep(1)] });
    expect(viewOf(squat, short).text).toMatch(/Use the result as a guide/);
    expect(viewOf(uncalibrated, short).text).not.toMatch(/guide/);
    for (const over of [limited, ...noisy]) expect(viewOf(squat, report(over)).text).toMatch(/Film again before you change anything/);
  });

  it('lists raw checks without tips or verdict text', () => {
    const r = report({ findings: [bad('Depth', [1, 3]), good('Chest'), { ok: false, text: 'Hips: sagged.' }] });
    expect(rawChecks(r)).toEqual([
      { label: 'Depth', text: 'flagged in reps 1, 3', t: 1 },
      { label: 'Chest', text: 'not flagged' },
      { label: 'Hips', text: 'flagged' },
    ]);
  });
});

describe('failure messages', () => {
  it('says a stopped or missing worker is not the person’s fault, and what to do', () => {
    for (const message of ['Worker stopped', 'Pose worker unavailable']) {
      const text = failureText(new Error(message), 'video sampling', false);
      expect(text).toMatch(/not a problem with your form or filming/);
      expect(text).toMatch(/try again/);
      expect(text).not.toMatch(/visible|in front/);
    }
  });

  it('mentions the background only when the page is in it', () => {
    expect(failureText(new Error('Worker stopped'), 'video sampling', true)).toMatch(/in the background/);
  });

  it('gives a next step for a video it cannot read and for anything unknown', () => {
    expect(failureText(new Error('Playback stalled'), 'video sampling', false)).toMatch(/shorter clip or another browser/);
    expect(failureText('odd', 'first frame', false)).toMatch(/stopped during first frame\. Reload the page/);
  });
});

describe('priority', () => {
  it('is the first fault in the rules order', () => {
    expect(priority(squat, report({ findings: [good('Depth'), bad('Chest', [1]), bad('Tempo', [1, 2, 3])] }))?.text).toMatch(/^Chest/);
  });

  it('is withheld on a noisy clip or an uncalibrated movement, and absent with no fault', () => {
    for (const over of [limited, ...noisy]) expect(priority(squat, report(over))).toBeUndefined();
    expect(priority(uncalibrated, report())).toBeUndefined();
    expect(priority(squat, report({ findings: [good('Depth')] }))).toBeUndefined();
  });
});

describe('timeline', () => {
  const marks = (r: Scored, info = squat) => timeline(info, r).map((i) => i.mark);

  it('marks the strongest rep and the one that needs attention', () => {
    expect(marks(report())).toEqual([undefined, 'strongest', 'attention']);
  });

  it('keeps unclear reps in their place, with no verdict', () => {
    const items = timeline(squat, report({ perRep: [rep(1), rep(3)], reps: 2, unclear: [2], findings: [good('Depth')] }));
    expect(items.map((i) => i.n)).toEqual([1, 2, 3]);
    expect(items[1]).toEqual({ n: 2 });
  });

  it('names no strongest rep when clean reps tie, or with one judged rep', () => {
    expect(marks(report({ perRep: [rep(1, [], 80), rep(2, [], 80, true)] }))).toEqual([undefined, undefined]);
    expect(marks(report({ reps: 1, perRep: [rep(1, [], 80, true)] }))).toEqual([undefined]);
  });

  it('marks nothing on a noisy clip or an uncalibrated movement, but keeps every rep', () => {
    expect(marks(report(limited))).toEqual([undefined, undefined, undefined]);
    for (const over of noisy) expect(marks(report(over)).every((m) => m === undefined)).toBe(true);
    expect(marks(report(), uncalibrated)).toEqual([undefined, undefined, undefined]);
    expect(timeline(uncalibrated, report()).map((i) => i.rep?.n)).toEqual([1, 2, 3]);
  });

  it('points attention at a rep with the priority fault, not one with more minor faults', () => {
    const r = report({ perRep: [rep(1, ['Tempo', 'Consistency']), rep(2, ['Depth'])], findings: [bad('Depth', [2]), bad('Tempo', [1]), bad('Consistency', [1])] });
    expect(marks(r)).toEqual([undefined, 'attention']);
  });
});

describe('comparing tries', () => {
  const lines = (a: Scored, b: Scored) => {
    const c = compareAttempts(attemptOf(squat, a), attemptOf(squat, b));
    return c && 'lines' in c ? c.lines.join(' ') : undefined;
  };
  const fixed = report({ reps: 4, good: 4, perRep: [1, 2, 3, 4].map((n) => rep(n)), findings: [good('Depth'), good('Chest'), good('Tempo'), good('Consistency')] });

  it('compares the clean count and the last priority', () => {
    expect(lines(report(), fixed)).toBe('Clean reps: 2 of 3 last time, 4 of 4 this time. Depth: flagged in 1 rep last time, not flagged this time.');
  });

  it('names a fault that is new this time', () => {
    expect(lines(fixed, report())).toContain('New this time: Depth.');
  });

  it('never compares different movements, or without an earlier try', () => {
    expect(compareAttempts(attemptOf(infoOf('lunge'), report()), attemptOf(squat, report()))).toBeNull();
    expect(compareAttempts(undefined, attemptOf(squat, report()))).toBeNull();
  });

  it('never compares an uncalibrated movement', () => {
    expect(compareAttempts(attemptOf(uncalibrated, report()), attemptOf(uncalibrated, fixed))).toBeNull();
    expect(attemptOf(uncalibrated, report()).focus).toBeNull();
  });

  it('refuses when either try is noisy or too short', () => {
    for (const over of [limited, ...noisy]) {
      expect(compareAttempts(attemptOf(squat, report(over)), attemptOf(squat, report()))).toHaveProperty('why');
      expect(compareAttempts(attemptOf(squat, report()), attemptOf(squat, report(over)))).toHaveProperty('why');
    }
    expect(compareAttempts(attemptOf(squat, report()), attemptOf(squat, report({ reps: 1, perRep: [rep(1)] })))).toHaveProperty('why');
  });

  it('leaves out the clean count when the two clips ran different checks', () => {
    const front = report({ findings: [good('Chest'), good('Knees'), good('Tempo'), good('Consistency')] });
    const text = lines(report(), front);
    expect(text).not.toContain('Clean reps');
    expect(text).toContain('Depth could not be checked this time.');
  });

  it('keeps only a small summary: no times, angles, frames or body points', () => {
    expect(Object.keys(attemptOf(squat, report())).sort()).toEqual(['adequate', 'calibrated', 'clean', 'flagged', 'focus', 'hold', 'judged', 'movement', 'total']);
    expect(attemptOf(squat, report()).flagged).toEqual({ Depth: 1 });
  });

  it('compares holds in seconds', () => {
    // Plank is not calibrated yet, so this checks the hold wording as it would read once it is.
    const hold = (over: Partial<Scored>) => attemptOf({ ...infoOf('plank'), calibrated: true }, report({ hold: true, reps: 20, good: 12, perRep: [], findings: [{ ok: false, text: 'Hips: sagged.', t: 2 }], ...over }));
    expect(compareAttempts(hold({}), hold({ good: 18 }))).toEqual({ lines: ['Seconds in good position: 12 of 20 last time, 18 of 20 this time.', 'Hips: flagged last time, flagged again this time.'] });
    expect(compareAttempts(hold({ reps: 5 }), hold({}))).toHaveProperty('why');
  });
});
