import { missingVideo, poorCoverage, recordedSetup, targetFps } from './recorded-check';
import type { Movement, SamplingAudit } from './form-check';
import { describe, expect, it } from 'vitest';
import { exercises } from './exercises';
import { analyse, angle, faultsOf, type Frame, inFrame, liveCount, movementFor, movements, movementsFor, playbackRate, type Point, setupCheck, trimIdle } from './form-check';
import { type Fixture, fixtureMisses, loadFixtures } from './form-check-fixtures';

// MediaPipe pose indices: 0 nose, 11/12 shoulders, 13/14 elbows, 15/16 wrists, 23/24 hips, 25/26 knees, 27/28 ankles.
type XY = [number, number];
type Joints = { N?: XY; S: XY; E?: XY; W?: XY; H: XY; K: XY; A: XY };
const LEFT = { S: 11, E: 13, W: 15, H: 23, K: 25, A: 27 } as const;
const RIGHT = { S: 12, E: 14, W: 16, H: 24, K: 26, A: 28 } as const;

/** A pose with both sides at the same place (a side view), unless `right` moves the far side. */
function pose(j: Joints, right: Partial<Joints> = {}): Point[] {
  const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  const put = (idx: Record<string, number>, js: Partial<Joints>) => {
    for (const [k, i] of Object.entries(idx)) {
      const v = js[k as keyof Joints];
      if (v) p[i] = { x: v[0], y: v[1], visibility: 1 };
    }
  };
  put(LEFT, { E: j.S, W: j.S, ...j });
  put(RIGHT, { E: j.S, W: j.S, ...j, ...right });
  p[0] = { x: (j.N ?? [j.S[0], j.S[1] - 0.08])[0], y: (j.N ?? [j.S[0], j.S[1] - 0.08])[1], visibility: 1 };
  return p;
}

/** Frames at 10 per second, moving in a straight line between key poses, `steps` frames (default 8) per leg. */
function clip(keys: Point[][], steps = 8): Frame[] {
  const frames: Frame[] = [];
  for (let k = 0; k < keys.length - 1; k++)
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      frames.push({ t: frames.length / 10, pose: keys[k]!.map((a, i) => ({ x: a.x + (keys[k + 1]![i]!.x - a.x) * f, y: a.y + (keys[k + 1]![i]!.y - a.y) * f, visibility: 1 })) });
    }
  frames.push({ t: frames.length / 10, pose: keys.at(-1)! });
  return frames;
}

const ok = (r: ReturnType<typeof analyse>, word: string) => ('error' in r ? undefined : r.findings.find((f) => f.text.toLowerCase().includes(word))?.ok);

// Known synthetic poses exercise the same setup, cadence, coverage and audit checks as the recorded path.
function recordedPair(m: Movement, rest: Point[], peak: Point[], fault: Point[], label: string) {
  for (const [name, apex, expected] of [['correct', peak, true], ['faulty', fault, false]] as const) {
    it('recorded '+name+' '+m+' checks '+label, () => {
      const fps=targetFps(m);
      const frames=clip([rest,apex,rest,apex,rest],fps===20?14:15).map((frame,i)=>({...frame,t:i/fps}));
      const end=frames.length/fps;
      expect(recordedSetup(m,frames,1)).toBeNull();
      expect(missingVideo(frames,end,fps)).toBe(false);
      expect(poorCoverage(m,frames,end)).toBe(false);
      const audit: SamplingAudit={step:0,windows:[]};
      const result=analyse(m,trimIdle(m,frames),1,audit);
      expect(result).toMatchObject({reps:2,unclear:[]});
      expect(ok(result,label)).toBe(expected);
      expect(result).toEqual(analyse(m,frames,1));
      // Same authored joint trajectory at a 60 Hz reference cadence.
      const dense=clip([rest,apex,rest,apex,rest],fps===20?42:90).map((frame,i)=>({...frame,t:i/60}));
      const reference=analyse(m,dense);
      if ('error' in reference || 'error' in result) throw Error('Unscored sequence');
      expect(result.reps).toEqual(reference.reps);
      expect(result.perRep.map(r=>r.faults)).toEqual(reference.perRep.map(r=>r.faults));
      expect(analyse(m,frames.slice(0,(frames.length-1)/4+1))).toHaveProperty('error');
      expect(analyse(m,frames.map(f=>({...f,pose:rest})))).toHaveProperty('error');
      const broken=frames.filter(f=>f.t<end*0.25 || f.t>end*0.75);
      expect(missingVideo(broken,end,fps)).toBe(true);
      expect(poorCoverage(m,broken,end)).toBe(true);
    });
  }
}

function rangePreview(m:Movement, frames:Frame[]) {
  return analyse(m,frames,1,{step:0,windows:[],strictRange:true});
}

describe('angle', () => {
  it('measures the angle at the middle point in degrees', () => {
    expect(angle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90);
    expect(angle({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180);
  });
});

// Side view squat: standing tall, then a bottom position.
const stand = pose({ S: [0.5, 0.2], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
const deep = pose({ S: [0.5, 0.45], H: [0.4, 0.7], K: [0.6, 0.7], A: [0.5, 0.9] });
const shallow = pose({ S: [0.47, 0.32], H: [0.42, 0.6], K: [0.55, 0.7], A: [0.5, 0.9] });
const leaning = pose({ S: [0.65, 0.55], H: [0.4, 0.7], K: [0.6, 0.7], A: [0.5, 0.9] });

describe('squat', () => {
  recordedPair('squat',stand,deep,shallow,'depth');
  it('counts reps and passes depth when the hips reach knee height', () => {
    const r = analyse('squat', clip([stand, deep, stand, deep, stand]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    expect(ok(r, 'depth')).toBe(true);
    expect(ok(r, 'chest')).toBe(true);
  });

  it('flags shallow reps and says in how many', () => {
    const r = analyse('squat', clip([stand, deep, stand, shallow, stand]));
    expect(ok(r, 'depth')).toBe(false);
    if ('error' in r) throw new Error(r.error);
    const depth = r.findings.find((f) => f.text.toLowerCase().includes('depth'))!;
    expect(depth.text).toContain('1 of 2');
    // "Show me" jumps to the shallow rep's bottom, in the second half of the clip.
    expect(depth.t).toBeGreaterThan(2);
  });

  it('reports rep by rep: which reps were good, which failed and why, with a tip', () => {
    const r = analyse('squat', clip([stand, deep, stand, deep, stand, shallow, stand], 15));
    if ('error' in r) throw new Error(r.error);
    expect(r.good).toBe(2);
    expect(r.perRep.map((x) => [x.n, x.faults])).toEqual([[1, []], [2, []], [3, ['Depth', 'Consistency']]]);
    // Each rep's time points at its bottom, so "Show me" lands on it.
    expect(r.perRep[2]!.t).toBeGreaterThan(r.perRep[1]!.t);
    const depth = r.findings.find((f) => f.text.startsWith('Depth'))!;
    expect(depth.reps).toEqual([3]);
    expect(depth.tip).toMatch(/\w/);
    expect(r.findings.filter((f) => f.ok).every((f) => f.tip === undefined)).toBe(true);
    // The numbers behind each rep: the joint read, its angle at the bottom, and the rep's length.
    expect(r.joint).toBe('Knee');
    expect(r.perRep[0]!.angle).toBe(Math.round(angle(deep[23]!, deep[25]!, deep[27]!)));
    expect(r.perRep[2]!.angle).toBeGreaterThan(r.perRep[0]!.angle);
    // Tempo: each leg of the clip takes 1.5 s, so about 1.5 s down and 1.5 s up.
    expect(r.phaseNames).toEqual(['Down', 'Up']);
    for (const p of r.perRep[0]!.phases) expect(p).toBeGreaterThan(1);
    expect(r.perRep[0]!.phases[0]).toBeLessThan(2);
  });

  it('flags reps that drop fast, and passes a controlled descent', () => {
    expect(ok(analyse('squat', clip([stand, deep, stand, deep, stand], 5)), 'tempo')).toBe(false);
    expect(ok(analyse('squat', clip([stand, deep, stand, deep, stand], 20)), 'tempo')).toBe(true);
  });

  it('flags depth that varies between reps, and names a last rep as fatigue', () => {
    const steady = analyse('squat', clip([stand, deep, stand, deep, stand, deep, stand], 15));
    expect(ok(steady, 'consistency')).toBe(true);
    const r = analyse('squat', clip([stand, deep, stand, deep, stand, shallow, stand], 15));
    if ('error' in r) throw new Error(r.error);
    const c = r.findings.find((f) => f.text.startsWith('Consistency'))!;
    expect(c.ok).toBe(false);
    expect(c.reps).toEqual([3]);
    expect(c.text).toMatch(/last/);
    expect(c.tip).toMatch(/\w/);
    // One rep has nothing to compare against.
    expect(ok(analyse('squat', clip([stand, deep, stand], 15)), 'consistency')).toBeUndefined();
  });

  it('reads a tall phone video in true proportions', () => {
    // The model gives x as a share of the width and y of the height. In a 9:16 video the same body has x spread 16/9 wider.
    const ratio = 9 / 16;
    const tall = (frames: Frame[]) => frames.map((f) => ({ ...f, pose: f.pose!.map((p) => ({ ...p, x: 0.5 + (p.x - 0.5) / ratio })) }));
    const square = analyse('squat', clip([stand, deep, stand, leaning, stand], 15));
    const phone = analyse('squat', tall(clip([stand, deep, stand, leaning, stand], 15)), ratio);
    if ('error' in square || 'error' in phone) throw new Error('no reps');
    expect(phone.perRep.map((r) => r.angle)).toEqual(square.perRep.map((r) => r.angle));
    expect(phone.findings.map((f) => [f.text, f.ok])).toEqual(square.findings.map((f) => [f.text, f.ok]));
  });

  it('counts a quarter squat as a rep, and flags its depth', () => {
    const quarter = pose({ S: [0.5, 0.25], H: [0.45, 0.55], K: [0.56, 0.72], A: [0.5, 0.9] });
    const k = angle(quarter[23]!, quarter[25]!, quarter[27]!);
    expect(k).toBeGreaterThan(125);
    expect(k).toBeLessThan(140);
    const r = analyse('squat', clip([stand, deep, stand, quarter, stand], 15));
    expect('error' in r ? r.error : r.reps).toBe(2);
    expect(ok(r, 'depth')).toBe(false);
  });

  it('flags the chest dropping forward', () => {
    expect(ok(analyse('squat', clip([stand, leaning, stand])), 'chest')).toBe(false);
  });

  it('flags knees caving in on a front view', () => {
    // Facing the camera: left side at x 0.4, right side at x 0.6.
    const up = pose({ S: [0.4, 0.2], H: [0.42, 0.5], K: [0.42, 0.7], A: [0.42, 0.9] }, { S: [0.6, 0.2], H: [0.58, 0.5], K: [0.58, 0.7], A: [0.58, 0.9] });
    const down = (kx: number) => pose({ S: [0.4, 0.45], H: [0.42, 0.7], K: [kx, 0.66], A: [0.42, 0.9] }, { S: [0.6, 0.45], H: [0.58, 0.7], K: [1 - kx, 0.66], A: [0.58, 0.9] });
    expect(ok(analyse('squat', clip([up, down(0.38), up])), 'knees')).toBe(true);
    expect(ok(analyse('squat', clip([up, down(0.47), up])), 'knees')).toBe(false);
  });
});

describe('push-up', () => {
  // Side view, body roughly horizontal: S shoulder, H hip, A ankle; W hand on the floor.
  const top = pose({ S: [0.3, 0.5], E: [0.3, 0.6], W: [0.3, 0.7], H: [0.55, 0.55], K: [0.7, 0.6], A: [0.85, 0.65] });
  const bottom = pose({ S: [0.3, 0.65], E: [0.4, 0.62], W: [0.3, 0.7], H: [0.55, 0.66], K: [0.7, 0.66], A: [0.85, 0.65] });
  const sag = pose({ S: [0.3, 0.65], E: [0.4, 0.62], W: [0.3, 0.7], H: [0.55, 0.76], K: [0.7, 0.7], A: [0.85, 0.65] });

  it('rejects a bent-elbow finish even after reaching depth', () => {
    const bent=pose({S:[0.3,0.5],E:[0.318,0.6],W:[0.3,0.7],H:[0.55,0.55],K:[0.7,0.6],A:[0.85,0.65]});
    expect(rangePreview('push-up',clip([top,bottom,bent],15))).toMatchObject({reps:1,good:0,perRep:[{faults:['Range']}]});
  });
  recordedPair('push-up',top,bottom,sag,'body line');
  it('passes a straight body that goes low', () => {
    const r = analyse('push-up', clip([top, bottom, top]));
    expect('error' in r ? r.error : r.reps).toBe(1);
    expect(ok(r, 'body line')).toBe(true);
    expect(ok(r, 'depth')).toBe(true);
  });

  it('flags hips that sag', () => {
    const r = analyse('push-up', clip([top, sag, top]));
    expect(ok(r, 'body line')).toBe(false);
    if ('error' in r) throw new Error(r.error);
    expect(r.findings.find((f) => !f.ok)!.text).toMatch(/sag/i);
  });
});

describe('jab', () => {
  // Side view: the left (lead) hand punches across the frame; the right hand guards the chin.
  const body = { S: [0.5, 0.3] as XY, H: [0.5, 0.6] as XY, K: [0.5, 0.75] as XY, A: [0.5, 0.9] as XY };
  const guardR = { S: [0.6, 0.3] as XY, E: [0.62, 0.42] as XY, W: [0.58, 0.24] as XY };
  const guard = pose({ ...body, E: [0.42, 0.42], W: [0.45, 0.24] }, guardR);
  const out = pose({ ...body, E: [0.35, 0.3], W: [0.2, 0.3] }, guardR);
  const outDropped = pose({ ...body, E: [0.35, 0.3], W: [0.2, 0.3] }, { ...guardR, W: [0.62, 0.55] });

  it('does not praise a jab that stops just short of extension', () => {
    const bent=pose({...body,E:[0.35,0.335],W:[0.2,0.3]},guardR);
    expect(ok(analyse('jab',clip([guard,bent,guard],12)),'extension')).toBe(false);
  });
  recordedPair('jab',guard,out,outDropped,'rear hand');
  it('passes a full extension with the rear hand up', () => {
    const r = analyse('jab', clip([guard, out, guard, out, guard]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    expect(ok(r, 'extension')).toBe(true);
    expect(ok(r, 'rear hand')).toBe(true);
  });

  it('judges no tempo, since a jab should snap', () => {
    expect(ok(analyse('jab', clip([guard, out, guard, out, guard], 3)), 'tempo')).toBeUndefined();
  });

  it('flags the rear hand dropping', () => {
    expect(ok(analyse('jab', clip([guard, outDropped, guard])), 'rear hand')).toBe(false);
  });

  it('says nothing about the rear hand when the camera cannot see it', () => {
    const hide = (frames: Frame[]) => frames.map((f) => ({ ...f, pose: f.pose!.map((p, i) => (i === 16 ? { ...p, visibility: 0.2 } : p)) }));
    const r = analyse('jab', hide(clip([guard, outDropped, guard])));
    expect(ok(r, 'extension')).toBe(true);
    expect(ok(r, 'rear hand')).toBeUndefined();
  });
});

describe('overhead press', () => {
  const rack = pose({ S: [0.5, 0.3], E: [0.55, 0.38], W: [0.52, 0.24], H: [0.5, 0.6], K: [0.5, 0.75], A: [0.5, 0.9] });
  const up = pose({ S: [0.5, 0.3], E: [0.5, 0.18], W: [0.5, 0.06], H: [0.5, 0.6], K: [0.5, 0.75], A: [0.5, 0.9] });
  const leanBack = pose({ S: [0.38, 0.32], E: [0.4, 0.2], W: [0.42, 0.08], H: [0.5, 0.6], K: [0.5, 0.75], A: [0.5, 0.9] });

  it('does not praise a press stopped short of elbow extension', () => {
    const bent=pose({ S:[0.5,0.3], E:[0.526,0.18], W:[0.5,0.06], H:[0.5,0.6], K:[0.5,0.75], A:[0.5,0.9] });
    expect(ok(analyse('overhead-press',clip([rack,bent,rack],15)),'lockout')).toBe(false);
  });
  recordedPair('overhead-press',rack,up,leanBack,'lean');
  it('passes a straight lockout overhead', () => {
    const r = analyse('overhead-press', clip([rack, up, rack]));
    expect('error' in r ? r.error : r.reps).toBe(1);
    expect(ok(r, 'lockout')).toBe(true);
    expect(ok(r, 'lean')).toBe(true);
  });

  it('flags leaning back', () => {
    expect(ok(analyse('overhead-press', clip([rack, leanBack, rack])), 'lean')).toBe(false);
  });
});

describe('deadlift', () => {
  const floor = pose({ S: [0.62, 0.5], H: [0.4, 0.55], K: [0.55, 0.72], A: [0.5, 0.9] });
  const lockout = pose({ S: [0.5, 0.22], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
  const soft = pose({ S: [0.58, 0.28], H: [0.48, 0.52], K: [0.53, 0.71], A: [0.5, 0.9] });

  it('rejects bent knees at the top even with straight hips', () => {
    const bent=pose({ S:[0.5,0.22],H:[0.5,0.5],K:[0.5,0.7],A:[0.42,0.9] });
    expect(ok(rangePreview('deadlift',clip([floor,bent,floor],15)),'range:')).toBe(false);
  });
  recordedPair('deadlift',floor,lockout,soft,'lockout');
  it('passes a full lockout', () => {
    const r = analyse('deadlift', clip([floor, lockout, floor, lockout]));
    expect('error' in r ? r.error : r.reps).toBe(1);
    expect(ok(r, 'lockout')).toBe(true);
  });

  it('flags a lockout without the hips fully forward', () => {
    expect(ok(analyse('deadlift', clip([floor, soft, floor, soft])), 'lockout')).toBe(false);
  });
  it('flags straight legs at the start', () => {
    const stiff = pose({ S: [0.7, 0.55], H: [0.45, 0.5], K: [0.47, 0.7], A: [0.48, 0.9] });
    expect(ok(analyse('deadlift', clip([stiff, lockout, stiff])), 'knees')).toBe(false);
    expect(ok(analyse('deadlift', clip([floor, lockout, floor])), 'knees')).toBe(true);
  });
});

describe('lunge', () => {
  const tall = pose({ S: [0.5, 0.2], H: [0.5, 0.5], K: [0.55, 0.7], A: [0.55, 0.9] }, { K: [0.45, 0.7], A: [0.4, 0.9] });
  const low = pose({ S: [0.5, 0.45], H: [0.5, 0.72], K: [0.7, 0.72], A: [0.7, 0.9] }, { K: [0.4, 0.88], A: [0.25, 0.9] });
  it('does not praise a partial return from a deep lunge', () => {
    const bent=pose({ S:[0.5,0.2],H:[0.5,0.5],K:[0.57,0.7],A:[0.57,0.9] });
    expect(ok(rangePreview('lunge',clip([tall,low,bent],15)),'range:')).toBe(false);
  });
  recordedPair('lunge',tall,low,pose({S:[0.5,0.36],H:[0.5,0.65],K:[0.7,0.72],A:[0.7,0.9]},{K:[0.4,0.8],A:[0.25,0.9]}),'depth');
  it('counts a rep and passes depth', () => {
    const r = analyse('lunge', clip([tall, low, tall]));
    expect('error' in r ? r.error : r.reps).toBe(1);
    expect(ok(r, 'depth')).toBe(true);
  });
});

describe('when the video is not usable', () => {
  it('asks for the whole body in frame', () => {
    const frames = clip([stand, deep, stand]).map((f, i) => (i % 3 ? { ...f, pose: null } : f));
    expect(analyse('squat', frames)).toEqual({ error: expect.stringMatching(/whole body/) });
  });

  it('says when it finds no reps', () => {
    expect(analyse('squat', clip([stand, stand, stand]))).toEqual({ error: expect.stringMatching(/No reps/) });
  });

  it('ignores joints the model is unsure of', () => {
    const frames = clip([stand, deep, stand]).map((f) => ({ ...f, pose: f.pose!.map((p) => ({ ...p, visibility: 0.1 })) }));
    expect(analyse('squat', frames)).toEqual({ error: expect.stringMatching(/whole body/) });
  });
});

describe('movementFor', () => {
  it('links exercise pages to the checker, and every linked page exists', () => {
    expect(movementFor('goblet-squat')).toBe('squat');
    expect(movementFor('barbell-curl')).toBeUndefined();
    const slugs = new Set(exercises().map((e) => e.slug));
    for (const s of ['barbell-squat', 'bodyweight-squat', 'goblet-squat', 'front-barbell-squat', 'dumbbell-squat', 'barbell-deadlift', 'sumo-deadlift', 'pushups', 'push-ups-with-feet-elevated', 'push-ups-close-triceps-position', 'standing-military-press', 'standing-dumbbell-press', 'bodyweight-walking-lunge', 'dumbbell-lunges', 'barbell-lunge'])
      expect(slugs.has(s) && movementFor(s) !== undefined, s).toBe(true);
  });

  it('links the jab lesson card to the jab check', () => {
    expect(movementFor('jab')).toBe('jab');
  });
});

describe('calibration gate', () => {
  it('shows athletes only calibrated movements, and admins all of them', () => {
    expect(movementsFor(false).every((m) => m.calibrated)).toBe(true);
    expect(movementsFor(false).map((m) => m.id)).not.toContain('romanian-deadlift');
    expect(movementsFor(true).map((m) => m.id)).toContain('romanian-deadlift');
  });

  it('links no exercise page to a movement that is not calibrated', () => {
    expect(movementFor('romanian-deadlift')).toBeUndefined();
  });
});

describe('romanian deadlift', () => {
  const stand = pose({ S: [0.5, 0.2], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
  const hinge = pose({ S: [0.28, 0.48], H: [0.6, 0.5], K: [0.54, 0.7], A: [0.5, 0.9] });
  const short = pose({ S: [0.36, 0.3], H: [0.56, 0.5], K: [0.52, 0.7], A: [0.5, 0.9] });
  const squat = pose({ S: [0.32, 0.5], H: [0.62, 0.6], K: [0.42, 0.68], A: [0.5, 0.9] });
  const soft = pose({ S: [0.44, 0.23], H: [0.52, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });

  it('passes a deep hinge with soft knees and a full lockout', () => {
    const r = analyse('romanian-deadlift', clip([stand, hinge, stand, hinge, stand]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['depth:', 'knees:', 'lockout:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags a short hinge', () => {
    const r = analyse('romanian-deadlift', clip([stand, short, stand]));
    expect(ok(r, 'depth:')).toBe(false);
    expect(ok(r, 'knees:')).toBe(true);
  });

  it('flags squatting the weight down', () => {
    expect(ok(analyse('romanian-deadlift', clip([stand, squat, stand])), 'knees:')).toBe(false);
  });

  it('flags standing up short of straight', () => {
    const r = analyse('romanian-deadlift', clip([stand, hinge, soft, hinge, soft]));
    expect(ok(r, 'lockout:')).toBe(false);
  });
});

describe('glute bridge', () => {
  // Lying side on: shoulders on the floor at the left, feet at the right.
  const floor = pose({ S: [0.2, 0.8], H: [0.5, 0.8], K: [0.65, 0.62], A: [0.75, 0.8] });
  const top = pose({ S: [0.2, 0.8], H: [0.5, 0.68], K: [0.65, 0.62], A: [0.75, 0.8] });
  const low = pose({ S: [0.2, 0.8], H: [0.5, 0.725], K: [0.65, 0.62], A: [0.75, 0.8] });
  const arched = pose({ S: [0.2, 0.8], H: [0.5, 0.63], K: [0.65, 0.62], A: [0.75, 0.8] });

  it('passes hips driven up into one straight line', () => {
    const r = analyse('glute-bridge', clip([floor, top, floor, top, floor]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    expect(ok(r, 'lockout:')).toBe(true);
    expect(ok(r, 'lower back:')).toBe(true);
  });

  it('flags hips that stop short of the line', () => {
    expect(ok(analyse('glute-bridge', clip([floor, low, floor])), 'lockout:')).toBe(false);
  });

  it('flags arching past the line', () => {
    const r = analyse('glute-bridge', clip([floor, arched, floor]));
    expect(ok(r, 'lower back:')).toBe(false);
    expect(ok(r, 'lockout:')).toBe(true);
  });
});

describe('kettlebell swing', () => {
  const hinge = pose({ S: [0.3, 0.48], E: [0.42, 0.6], W: [0.52, 0.7], H: [0.6, 0.5], K: [0.54, 0.7], A: [0.5, 0.9] });
  const chest = pose({ S: [0.5, 0.2], E: [0.38, 0.24], W: [0.26, 0.26], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
  const overhead = pose({ S: [0.5, 0.2], E: [0.48, 0.08], W: [0.46, -0.04], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
  const low = pose({ S: [0.5, 0.2], E: [0.44, 0.34], W: [0.38, 0.46], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });
  const squat = pose({ S: [0.34, 0.52], E: [0.46, 0.62], W: [0.54, 0.7], H: [0.62, 0.62], K: [0.42, 0.68], A: [0.5, 0.9] });
  const soft = pose({ S: [0.43, 0.24], E: [0.33, 0.28], W: [0.22, 0.3], H: [0.52, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] });

  it('passes a hip hinge that snaps to straight with the bell at chest height', () => {
    const r = analyse('kettlebell-swing', clip([chest, hinge, chest, hinge, chest]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['hinge:', 'hips:', 'bell:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags squatting the swing', () => {
    expect(ok(analyse('kettlebell-swing', clip([chest, squat, chest])), 'hinge:')).toBe(false);
  });

  it('flags hips that do not finish', () => {
    expect(ok(analyse('kettlebell-swing', clip([chest, hinge, soft, hinge, soft])), 'hips:')).toBe(false);
  });

  it('flags the bell going overhead, and the bell staying low', () => {
    expect(ok(analyse('kettlebell-swing', clip([chest, hinge, overhead, hinge, chest])), 'bell:')).toBe(false);
    expect(ok(analyse('kettlebell-swing', clip([chest, hinge, low, hinge, low])), 'bell:')).toBe(false);
  });
});

describe('cross', () => {
  // Side view from the rear-hand side: the near (right) hand throws; the lead hand guards the chin.
  const body = { S: [0.5, 0.3] as XY, H: [0.5, 0.6] as XY, K: [0.5, 0.75] as XY, A: [0.5, 0.9] as XY };
  const lead = { S: [0.4, 0.3] as XY, E: [0.38, 0.42] as XY, W: [0.42, 0.24] as XY };
  const guard = pose({ ...body, E: [0.58, 0.42], W: [0.55, 0.24] }, lead);
  const out = pose({ ...body, S: [0.46, 0.3], E: [0.32, 0.3], W: [0.17, 0.3] }, lead);
  const short = pose({ ...body, E: [0.38, 0.33], W: [0.25, 0.3] }, lead);
  const dropped = pose({ ...body, S: [0.46, 0.3], E: [0.32, 0.3], W: [0.17, 0.3] }, { ...lead, W: [0.38, 0.55] });
  const lunge = pose({ ...body, S: [0.3, 0.33], E: [0.18, 0.33], W: [0.05, 0.33] }, { S: [0.22, 0.33], E: [0.2, 0.42], W: [0.24, 0.27] });

  it('passes a full cross with the lead hand up and the body stacked', () => {
    const r = analyse('cross', clip([guard, out, guard, out, guard]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['extension:', 'lead hand:', 'balance:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags a short punch, a dropped lead hand, and lunging forward', () => {
    expect(ok(analyse('cross', clip([guard, short, guard])), 'extension:')).toBe(false);
    expect(ok(analyse('cross', clip([guard, dropped, guard])), 'lead hand:')).toBe(false);
    expect(ok(analyse('cross', clip([guard, lunge, guard])), 'balance:')).toBe(false);
  });
});

describe('lead hook', () => {
  // Facing the camera: the athlete's left arm is on the right of the picture.
  const body = { S: [0.6, 0.3] as XY, H: [0.57, 0.6] as XY, K: [0.57, 0.75] as XY, A: [0.57, 0.9] as XY, N: [0.5, 0.22] as XY };
  const rear = { S: [0.4, 0.3] as XY, E: [0.42, 0.42] as XY, W: [0.45, 0.24] as XY, H: [0.43, 0.6] as XY, K: [0.43, 0.75] as XY, A: [0.43, 0.9] as XY };
  const guard = pose({ ...body, E: [0.62, 0.42], W: [0.56, 0.24] }, rear);
  const hook = pose({ ...body, E: [0.72, 0.3], W: [0.66, 0.2] }, rear);
  const lowElbow = pose({ ...body, E: [0.7, 0.34], W: [0.62, 0.24] }, rear);
  const straight = pose({ ...body, E: [0.72, 0.3], W: [0.84, 0.3] }, rear);
  const dropped = pose({ ...body, E: [0.72, 0.3], W: [0.66, 0.2] }, { ...rear, W: [0.42, 0.52] });

  it('passes a hook with the elbow up, the arm bent and the rear hand home', () => {
    const r = analyse('lead-hook', clip([guard, hook, guard, hook, guard]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['elbow:', 'arm:', 'rear hand:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags a low elbow, a straight-arm swing, and a dropped rear hand', () => {
    expect(ok(analyse('lead-hook', clip([guard, lowElbow, guard])), 'elbow:')).toBe(false);
    expect(ok(analyse('lead-hook', clip([guard, straight, guard])), 'arm:')).toBe(false);
    expect(ok(analyse('lead-hook', clip([guard, dropped, guard])), 'rear hand:')).toBe(false);
  });
});

describe('dumbbell row', () => {
  // Bent over side on: back near flat, the arm hangs, then pulls.
  const legs = { H: [0.6, 0.45] as XY, K: [0.58, 0.68] as XY, A: [0.55, 0.9] as XY };
  const hang = pose({ S: [0.35, 0.45], E: [0.35, 0.58], W: [0.35, 0.7], ...legs });
  const pull = pose({ S: [0.35, 0.45], E: [0.47, 0.4], W: [0.42, 0.52], ...legs });
  const short = pose({ S: [0.35, 0.45], E: [0.42, 0.55], W: [0.33, 0.6], ...legs });
  const jerk = pose({ S: [0.37, 0.33], E: [0.49, 0.3], W: [0.44, 0.42], ...legs });

  it('passes a full pull with a still back', () => {
    const r = analyse('dumbbell-row', clip([hang, pull, hang, pull, hang]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['pull:', 'back:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags a short pull, and a back that jerks up', () => {
    expect(ok(analyse('dumbbell-row', clip([hang, short, hang])), 'pull:')).toBe(false);
    expect(ok(analyse('dumbbell-row', clip([hang, jerk, hang])), 'back:')).toBe(false);
  });
});

describe('bicep curl', () => {
  const legs = { H: [0.5, 0.5] as XY, K: [0.5, 0.7] as XY, A: [0.5, 0.9] as XY };
  const down = pose({ S: [0.5, 0.2], E: [0.5, 0.4], W: [0.5, 0.6], ...legs });
  const top = pose({ S: [0.5, 0.2], E: [0.5, 0.4], W: [0.38, 0.3], ...legs });
  const short = pose({ S: [0.5, 0.2], E: [0.5, 0.4], W: [0.33, 0.37], ...legs });
  const drift = pose({ S: [0.5, 0.2], E: [0.4, 0.37], W: [0.33, 0.22], ...legs });
  const swing = pose({ S: [0.58, 0.22], E: [0.58, 0.42], W: [0.46, 0.32], ...legs });
  const halfDown = pose({ S: [0.5, 0.2], E: [0.5, 0.4], W: [0.42, 0.56], ...legs });

  it('passes a full curl with the elbow pinned and the body still', () => {
    const r = analyse('bicep-curl', clip([down, top, down, top, down]));
    expect('error' in r ? r.error : r.reps).toBe(2);
    for (const w of ['range:', 'elbow:', 'swing:', 'bottom:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags a short curl, a drifting elbow, a body swing, and arms not straightened', () => {
    expect(ok(analyse('bicep-curl', clip([down, short, down])), 'range:')).toBe(false);
    expect(ok(analyse('bicep-curl', clip([down, drift, down])), 'elbow:')).toBe(false);
    expect(ok(analyse('bicep-curl', clip([down, swing, down])), 'swing:')).toBe(false);
    expect(ok(analyse('bicep-curl', clip([down, top, halfDown, top, halfDown])), 'bottom:')).toBe(false);
  });
});

/** The same pose for `seconds` at 10 frames a second. */
const hold = (p: Point[], seconds: number, from = 0): Frame[] => Array.from({ length: seconds * 10 }, (_, i) => ({ t: from + i / 10, pose: p }));
const join = (...parts: Frame[][]) => parts.flat().map((f, i) => ({ ...f, t: i / 10 }));

describe('plank (hold)', () => {
  const straight = pose({ S: [0.3, 0.6], E: [0.3, 0.7], W: [0.3, 0.8], H: [0.55, 0.65], K: [0.7, 0.68], A: [0.85, 0.71] });
  const sag = pose({ S: [0.3, 0.6], E: [0.3, 0.7], W: [0.3, 0.8], H: [0.55, 0.75], K: [0.7, 0.72], A: [0.85, 0.71] });
  const pike = pose({ S: [0.3, 0.6], E: [0.3, 0.7], W: [0.3, 0.8], H: [0.55, 0.52], K: [0.7, 0.62], A: [0.85, 0.71] });

  it('times a straight hold and finds no faults', () => {
    const r = analyse('plank', hold(straight, 20));
    if ('error' in r) throw new Error(r.error);
    expect(r.hold).toBe(true);
    expect(r.reps).toBe(20);
    expect(r.good).toBe(20);
    expect(ok(r, 'hips:')).toBe(true);
  });

  it('names sagging and piking, with seconds and the first moment', () => {
    const r = analyse('plank', join(hold(straight, 10), hold(sag, 6), hold(straight, 4)));
    if ('error' in r) throw new Error(r.error);
    expect(r.good).toBe(14);
    const f = r.findings.find((x) => !x.ok)!;
    expect(f.text).toMatch(/sagged for 6 of 20 seconds/);
    expect(f.t).toBe(10);
    const p = analyse('plank', hold(pike, 10));
    expect('error' in p ? p.error : p.findings.find((x) => !x.ok)?.text).toMatch(/piked/);
  });

  it('ignores a short wobble', () => {
    expect(ok(analyse('plank', join(hold(straight, 19), hold(sag, 0.5))), 'hips:')).toBe(true);
  });

  it('asks for a longer hold when there is none', () => {
    expect(analyse('plank', hold(straight, 2))).toEqual({ error: expect.stringMatching(/hold/) });
  });
});

describe('stance and guard (hold)', () => {
  // Facing the camera: the athlete's left side on the right of the picture.
  const body = (o: { lw?: XY; rw?: XY; le?: XY; re?: XY; la?: XY; ra?: XY; n?: XY } = {}) =>
    pose(
      { N: o.n ?? [0.5, 0.2], S: [0.6, 0.3], E: o.le ?? [0.6, 0.4], W: o.lw ?? [0.56, 0.24], H: [0.57, 0.55], K: [0.6, 0.72], A: o.la ?? [0.66, 0.9] },
      { S: [0.4, 0.3], E: o.re ?? [0.4, 0.4], W: o.rw ?? [0.44, 0.24], H: [0.43, 0.55], K: [0.4, 0.72], A: o.ra ?? [0.34, 0.9] },
    );

  it('passes hands up, elbows in, chin down and feet wide', () => {
    const r = analyse('stance-guard', hold(body(), 10));
    if ('error' in r) throw new Error(r.error);
    for (const w of ['hands:', 'elbows:', 'chin:', 'feet:']) expect(ok(r, w), w).toBe(true);
  });

  it('flags dropped hands, flared elbows, chin up and narrow feet', () => {
    expect(ok(analyse('stance-guard', hold(body({ lw: [0.62, 0.45] }), 10)), 'hands:')).toBe(false);
    expect(ok(analyse('stance-guard', hold(body({ le: [0.72, 0.36] }), 10)), 'elbows:')).toBe(false);
    expect(ok(analyse('stance-guard', hold(body({ n: [0.5, 0.1] }), 10)), 'chin:')).toBe(false);
    expect(ok(analyse('stance-guard', hold(body({ la: [0.55, 0.9], ra: [0.45, 0.9] }), 10)), 'feet:')).toBe(false);
  });
});

// Phase 1, "Trust": abstain on gaps, rep guards, the setup check and test fixtures (docs/plans/form-check-roadmap.md).

/** A side-view standing pose whose knee bends to `deg` degrees (180 is straight). */
function knee(deg: number): Point[] {
  const r = (deg * Math.PI) / 180;
  return pose({ S: [0.5, 0.2], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5 + 0.2 * Math.sin(r), 0.7 - 0.2 * Math.cos(r)] });
}

describe('range of motion', () => {
  for (const [moment,keys] of [['Start',[knee(160),knee(90),stand]],['Top',[stand,knee(90),knee(160)]]] as const) {
    it('counts partial knee extension at '+moment+' but never praises it', () => {
      expect(analyse('squat',clip([...keys],15))).toMatchObject({reps:1,good:1});
      const result=rangePreview('squat',clip([...keys],15));
      expect(result).toMatchObject({reps:1,good:0,perRep:[{faults:['Range']}]});
    });
  }
});

describe('frames the camera missed', () => {
  const two = () => clip([stand, deep, stand, deep, stand]);

  it('gives no verdict on a rep with a gap over 0.30 s, and says so', () => {
    // Drop 0.5 s in the middle of the second rep's way down.
    const frames = two().filter((f) => !(f.t > 1.85 && f.t < 2.35));
    const r = analyse('squat', frames);
    if ('error' in r) throw new Error(r.error);
    expect(r.reps).toBe(1);
    expect(r.unclear).toEqual([2]);
    expect(r.perRep.map((x) => x.n)).toEqual([1]);
  });

  it('gives no verdict on a rep with under 80% of its frames in one half', () => {
    // Every other frame lost on the second rep's way down: gaps of 0.2 s, but only half the frames.
    const frames = two().filter((f) => !(f.t > 1.65 && f.t < 2.4 && Math.round(f.t * 10) % 2));
    const r = analyse('squat', frames);
    if ('error' in r) throw new Error(r.error);
    expect(r.unclear).toEqual([2]);
    expect(r.reps).toBe(1);
  });

  it('keeps a shallow rep it could not see out of the fault count', () => {
    const frames = clip([stand, deep, stand, shallow, stand]).filter((f) => !(f.t > 1.85 && f.t < 2.35));
    const r = analyse('squat', frames);
    expect(ok(r, 'depth')).toBe(true);
  });

  it('reads real, uneven frame times', () => {
    // 30 frames a second with a few dropped here and there, as playback gives them.
    const dense = clip([stand, deep, stand, deep, stand], 24).map((f) => ({ ...f, t: f.t / 3 }));
    const r = analyse('squat', dense.filter((_, i) => i % 7 !== 3));
    expect('error' in r ? r.error : r.unclear).toEqual([]);
    expect('error' in r ? r.error : r.reps).toBe(2);
  });

  it('says so when it could see no rep clearly', () => {
    const frames = clip([stand, deep, stand]).filter((f) => !(f.t > 0.35 && f.t < 0.85));
    expect(analyse('squat', frames)).toEqual({ error: expect.stringMatching(/clearly/) });
  });
});

describe('rep guards', () => {
  it('does not count one-frame jitter across the zones as reps', () => {
    // Standing, with the knee reading flicking to 138 degrees for single frames.
    const frames: Frame[] = [];
    for (let i = 0; i < 40; i++) frames.push({ t: i / 10, pose: knee(i % 8 === 4 ? 138 : 170) });
    expect(analyse('squat', frames)).toEqual({ error: expect.stringMatching(/No reps/) });
  });

  it('does not count a slow swing under 25 degrees as a rep', () => {
    expect(analyse('squat', clip([knee(158), knee(137), knee(158)]))).toEqual({ error: expect.stringMatching(/No reps/) });
  });

  it('still counts a quick punch that holds each half for 0.20 s', () => {
    const body = { S: [0.5, 0.3] as XY, H: [0.5, 0.6] as XY, K: [0.5, 0.75] as XY, A: [0.5, 0.9] as XY };
    const guard = pose({ ...body, E: [0.58, 0.42], W: [0.6, 0.3] });
    const out = pose({ ...body, E: [0.62, 0.3], W: [0.74, 0.3] });
    expect(analyse('jab', clip([guard, out, guard], 2))).toMatchObject({ reps: 1 });
    // One frame out and straight back is a flicker, not a jab.
    expect(analyse('jab', clip([guard, out, guard], 1))).toEqual({ error: expect.stringMatching(/No reps/) });
  });
});

describe('setup check', () => {
  const side = clip([stand, stand, stand]);
  it('passes a side view with the whole body in frame', () => {
    expect(setupCheck('squat', side)).toBeNull();
  });

  it('stops when the legs are cut off', () => {
    const cut = side.map((f) => ({ ...f, pose: f.pose!.map((p, i) => (i >= 25 ? { ...p, visibility: 0.05 } : p)) }));
    expect(setupCheck('squat', cut)).toMatch(/whole body/);
  });

  it('stops a side-on movement filmed from the front, and a front movement filmed side on', () => {
    const front = clip([pose({ S: [0.6, 0.3], H: [0.58, 0.6], K: [0.58, 0.75], A: [0.58, 0.9] }, { S: [0.4, 0.3], H: [0.42, 0.6], K: [0.42, 0.75], A: [0.42, 0.9] })]);
    expect(setupCheck('deadlift', front)).toMatch(/side on/);
    expect(setupCheck('lead-hook', side)).toMatch(/facing the camera/);
    // A squat reads from either side: the knees check needs the front view.
    expect(setupCheck('squat', front)).toBeNull();
  });

  it('stops when no one is in the picture', () => {
    expect(setupCheck('squat', side.map((f) => ({ ...f, pose: null })))).toMatch(/could not see/i);
  });
});

describe('fault labels', () => {
  it('lists every fault a movement can name', () => {
    expect(faultsOf('squat')).toEqual(['Depth', 'Chest', 'Knees', 'Tempo', 'Consistency']);
    expect(faultsOf('plank')).toEqual(['Hips']);
    for (const m of movements) expect(faultsOf(m.id).length, m.id).toBeGreaterThan(0);
  });

  it('names only listed faults in its findings', () => {
    const r = analyse('squat', clip([stand, deep, stand, shallow, stand]));
    if ('error' in r) throw new Error(r.error);
    for (const f of r.findings) expect(faultsOf('squat')).toContain(f.text.split(':')[0]);
  });
});

describe('test clip fixtures', () => {
  const base = (labels: Fixture['labels']): Fixture => ({ schema: 1, movement: 'squat', view: 'side', aspect: 1, model: 'test', checkerVersion: 'test', frames: clip([stand, deep, stand, shallow, stand]), labels });

  it('passes every committed fixture: no fault labelled present is praised', () => {
    const all = loadFixtures();
    expect(all.length).toBeGreaterThan(0);
    for (const { name, fixture } of all) expect(fixtureMisses(fixture), name).toEqual([]);
  });

  it('fails a fixture whose present fault the check praises, and skips unsure labels', () => {
    expect(fixtureMisses(base({ kind: 'bad', subtle: false, final: false, faults: { Depth: 'present', Chest: 'present', Knees: 'unsure' } }))).toEqual(['Chest']);
  });
});

describe('playback speed', () => {
  it('plays at normal speed when the phone reads 15 or more frames a second', () => {
    expect(playbackRate(40)).toBe(1);
    expect(playbackRate(66)).toBe(1);
  });
  it('halves the speed on a slower phone, so it still reads at least 10 frames per second of video', () => {
    expect(playbackRate(70)).toBe(0.5);
    expect(playbackRate(150)).toBe(0.5);
  });
});

describe('rep by rep: which moment fell short', () => {
  it('names the moment and what went wrong in the weak rep, and marks the rep to copy', () => {
    const r = analyse('squat', clip([stand, deep, stand, deep, stand, shallow, stand], 15));
    if ('error' in r) throw new Error(r.error);
    expect(r.perRep.map((x) => x.notes.map((n) => `${n.moment}: ${n.text}`))).toEqual([[], [], ['Bottom: stopped above knee height', expect.stringMatching(/^Bottom: \d+ degrees short of your best rep, rep 1$/)]]);
    // Each note points at the rep's bottom, for "Show me".
    expect(r.perRep[2]!.notes[0]!.t).toBe(r.perRep[2]!.t);
    expect(r.perRep.filter((x) => x.best).map((x) => x.n)).toEqual([1]);
  });

  it('marks no rep to copy when there is only one, or none is clean', () => {
    const one = analyse('squat', clip([stand, deep, stand], 15));
    const none = analyse('squat', clip([stand, shallow, stand, shallow, stand], 15));
    for (const r of [one, none]) expect('error' in r ? r.error : r.perRep.some((x) => x.best)).toBe(false);
  });

  it('says a fast rep took too little time on the way down', () => {
    const r = analyse('squat', clip([stand, deep, stand], 5));
    if ('error' in r) throw new Error(r.error);
    const note = r.perRep[0]!.notes.find((n) => n.label === 'Tempo')!;
    expect(note.moment).toBe('Way down');
    expect(note.text).toMatch(/^took \d\.\d s, too fast$/);
    expect(note.t).toBeLessThan(r.perRep[0]!.t);
  });

  it('says which way the hips went in a push-up', () => {
    const top = pose({ S: [0.3, 0.5], E: [0.3, 0.6], W: [0.3, 0.7], H: [0.55, 0.55], K: [0.7, 0.6], A: [0.85, 0.65] });
    const sag = pose({ S: [0.3, 0.65], E: [0.4, 0.62], W: [0.3, 0.7], H: [0.55, 0.76], K: [0.7, 0.7], A: [0.85, 0.65] });
    const r = analyse('push-up', clip([top, sag, top]));
    if ('error' in r) throw new Error(r.error);
    expect(r.perRep[0]!.notes.find((n) => n.label === 'Body line')).toMatchObject({ moment: 'Through the rep', text: 'hips sagged' });
  });
});

describe('live counting', () => {
  it('counts a rep once it is back at rest, not halfway', () => {
    const frames = clip([stand, deep, stand, deep, stand], 15);
    const half = frames.filter((f) => f.t <= 4.5);
    expect(liveCount('squat', half)).toBe(1);
    expect(liveCount('squat', frames)).toBe(2);
  });

  it('counts while the person walks in, before the whole body shows', () => {
    const walkIn: Frame[] = Array.from({ length: 20 }, (_, i) => ({ t: i / 10, pose: null }));
    const set = clip([stand, deep, stand, deep, stand], 15).map((f) => ({ ...f, t: f.t + 2 }));
    expect(liveCount('squat', [...walkIn, ...set])).toBe(2);
  });

  it('counts seconds in position for a hold', () => {
    const straight = pose({ S: [0.3, 0.6], E: [0.3, 0.7], W: [0.3, 0.8], H: [0.55, 0.65], K: [0.7, 0.68], A: [0.85, 0.71] });
    const frames: Frame[] = Array.from({ length: 121 }, (_, i) => ({ t: i / 10, pose: straight }));
    expect(liveCount('plank', frames)).toBe(12);
  });

  it('trims the walk to and from the phone, so the check after the set reads only the set', () => {
    const away: Frame[] = Array.from({ length: 10 }, (_, i) => ({ t: i / 10, pose: null }));
    const cut = pose({ S: [0.5, 0.2], H: [0.5, 0.5], K: [0.5, 0.7], A: [0.5, 0.9] }).map((p, i) => (i >= 25 ? { ...p, visibility: 0.1 } : p));
    const set = clip([stand, deep, stand], 15).map((f) => ({ ...f, t: f.t + 1 }));
    const back = [{ t: 5, pose: cut }, { t: 5.1, pose: null }];
    const kept = trimIdle('squat', [...away, ...set, ...back]);
    expect(kept[0]!.t).toBe(1);
    expect(kept.at(-1)!.t).toBe(set.at(-1)!.t);
    expect(trimIdle('squat', away)).toEqual([]);
  });

  it('knows when the legs are out of view', () => {
    expect(inFrame('squat', stand)).toBe(true);
    expect(inFrame('squat', stand.map((p, i) => (i >= 25 ? { ...p, visibility: 0.1 } : p)))).toBe(false);
    expect(inFrame('squat', null)).toBe(false);
  });
});

/** Like clip, but each leg has its own number of frames, so one rep can be slower than another. */
function clipSteps(keys: Point[][], steps: number[]): Frame[] {
  const frames: Frame[] = [];
  for (let k = 0; k < keys.length - 1; k++)
    for (let s = 0; s < steps[k]!; s++) {
      const f = s / steps[k]!;
      frames.push({ t: frames.length / 10, pose: keys[k]!.map((a, i) => ({ x: a.x + (keys[k + 1]![i]!.x - a.x) * f, y: a.y + (keys[k + 1]![i]!.y - a.y) * f, visibility: 1 })) });
    }
  frames.push({ t: frames.length / 10, pose: keys.at(-1)! });
  return frames;
}

describe('trust extras (2026-12-18, from the form check prompts)', () => {
  it('says how many frames it saw clearly out of all frames read', () => {
    const frames = clip([stand, deep, stand, deep, stand]);
    frames[3] = { ...frames[3]!, pose: null };
    const r = analyse('squat', frames);
    if ('error' in r) throw new Error(r.error);
    expect(r.frames).toEqual({ seen: frames.length - 1, total: frames.length });
  });

  it('gives each rep its start and end time, around its turning point', () => {
    const r = analyse('squat', clip([stand, deep, stand, deep, stand]));
    if ('error' in r) throw new Error(r.error);
    for (const rep of r.perRep) {
      expect(rep.from).toBeLessThan(rep.t);
      expect(rep.to).toBeGreaterThan(rep.t);
    }
    expect(r.perRep[1]!.from).toBeGreaterThanOrEqual(r.perRep[0]!.to);
  });

  it('compares the lifting time of the first and last rep when it changed a lot', () => {
    // Three squats; the last one comes up twice as slowly.
    const r = analyse('squat', clipSteps([stand, deep, stand, deep, stand, deep, stand], [8, 8, 8, 8, 8, 16]));
    if ('error' in r) throw new Error(r.error);
    expect(r.slowdown).toBeDefined();
    expect(r.slowdown!.last).toBeGreaterThan(r.slowdown!.first);
    expect(r.slowdown!.pct).toBeGreaterThanOrEqual(50);
  });

  it('says nothing about lifting time with fewer than 3 reps, steady reps, or punches', () => {
    const two = analyse('squat', clipSteps([stand, deep, stand, deep, stand], [8, 8, 8, 16]));
    expect('error' in two ? 'error' : two.slowdown).toBeUndefined();
    const steady = analyse('squat', clip([stand, deep, stand, deep, stand, deep, stand]));
    expect('error' in steady ? 'error' : steady.slowdown).toBeUndefined();
    const body = { S: [0.5, 0.3] as XY, H: [0.5, 0.6] as XY, K: [0.5, 0.75] as XY, A: [0.5, 0.9] as XY };
    const guardR = { S: [0.6, 0.3] as XY, E: [0.62, 0.42] as XY, W: [0.58, 0.24] as XY };
    const g = pose({ ...body, E: [0.42, 0.42], W: [0.45, 0.24] }, guardR);
    const o = pose({ ...body, E: [0.35, 0.3], W: [0.2, 0.3] }, guardR);
    const jab = analyse('jab', clipSteps([g, o, g, o, g, o, g], [6, 6, 6, 6, 6, 12]));
    expect('error' in jab ? jab.error : jab.slowdown).toBeUndefined();
  });

  it('says shorter when the last rep came up faster', () => {
    const r = analyse('squat', clipSteps([stand, deep, stand, deep, stand, deep, stand], [8, 16, 8, 8, 8, 8]));
    if ('error' in r) throw new Error(r.error);
    expect(r.slowdown!.pct).toBeLessThanOrEqual(-15);
  });
});
