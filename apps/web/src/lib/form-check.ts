// The AI form check's rules: pose landmarks per frame in, reps and plain findings out.
// Pure code with no MediaPipe import, so it is tested without a browser. The video never leaves the phone.
// Image coordinates: x and y from 0 to 1, y grows downwards. Landmark indices follow MediaPipe Pose (33 points).

export type Point = { x: number; y: number; visibility?: number };
export type Frame = { t: number; pose: Point[] | null };
export type Movement = 'squat' | 'deadlift' | 'push-up' | 'overhead-press' | 'lunge' | 'jab';
export type Finding = {
  ok: boolean;
  text: string;
  /** Seconds into the video, for "Show me". */
  t?: number;
  /** The bad reps, numbered from 1. */
  reps?: number[];
  /** How to improve, for a fault only. */
  tip?: string;
};
/** One rep: its number, the time of its deepest point, the joint angle there, its length in seconds, and its faults ("Depth"). */
export type RepResult = { n: number; t: number; angle: number; seconds: number; faults: string[] };
export type Report = { reps: number; good: number; joint: string; perRep: RepResult[]; findings: Finding[] } | { error: string };

// Every movement is filmed side on: it shows depth, lockout and body line, and a jab crosses the picture.
export const movements: { id: Movement; name: string; slugs: string[] }[] = [
  { id: 'squat', name: 'Squat', slugs: ['barbell-squat', 'bodyweight-squat', 'goblet-squat', 'front-barbell-squat', 'dumbbell-squat'] },
  { id: 'deadlift', name: 'Deadlift', slugs: ['barbell-deadlift', 'sumo-deadlift'] },
  { id: 'push-up', name: 'Push-up', slugs: ['pushups', 'push-ups-with-feet-elevated', 'push-ups-close-triceps-position'] },
  { id: 'overhead-press', name: 'Overhead press', slugs: ['standing-military-press', 'standing-dumbbell-press'] },
  { id: 'lunge', name: 'Lunge', slugs: ['bodyweight-walking-lunge', 'dumbbell-lunges', 'barbell-lunge'] },
  // A jab straight at the camera foreshortens and would look short; side on, it crosses the picture.
  { id: 'jab', name: 'Jab', slugs: [] },
];

/** The checker movement for an exercise reference page, if the checker covers it. */
export function movementFor(slug: string): Movement | undefined {
  return movements.find((m) => m.slugs.includes(slug))?.id;
}

const IDX = {
  left: { S: 11, E: 13, W: 15, H: 23, K: 25, A: 27 },
  right: { S: 12, E: 14, W: 16, H: 24, K: 26, A: 28 },
} as const;
type Key = keyof typeof IDX.left;
type Side = Record<Key, Point>;
type Body = { near: Side; far: Side; nose: Point };

const SURE = 0.5; // below this visibility a landmark is a guess

export function angle(a: Point, b: Point, c: Point): number {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const d = Math.abs((r * 180) / Math.PI);
  return d > 180 ? 360 - d : d;
}

/** Degrees the hip-to-shoulder line leans away from vertical. */
const lean = (b: Side) => (Math.atan2(Math.abs(b.S.x - b.H.x), Math.abs(b.H.y - b.S.y)) * 180) / Math.PI;
const knee = (s: Side) => angle(s.H, s.K, s.A);
const hip = (s: Side) => angle(s.S, s.H, s.K);
const elbow = (s: Side) => angle(s.S, s.E, s.W);

/** at/body/v: the rep's extreme frame. start: the last frame before the rep left the rest zone. */
type Rep = { n: number; from: number; to: number; at: Frame; body: Body; v: number; start: Body; frames: { t: number; body: Body }[] };

type Spec = {
  need: Key[];
  /** The joint the signal reads, for the per-rep numbers. */
  joint: string;
  /** The number that rises and falls once per rep. */
  signal: (b: Body) => number;
  /** A rep leaves the rest zone, reaches the work zone, and comes back. */
  rest: (v: number) => boolean;
  work: (v: number) => boolean;
  extreme: 'min' | 'max';
  rules: (reps: Rep[]) => Finding[];
};

/** One finding over all reps: ok when no rep is bad; otherwise names how many and points at the first bad one. */
function rule(reps: Rep[], bad: (r: Rep) => boolean, okText: string, badText: (count: string, first: Rep) => string, tip: string): Finding {
  const worse = reps.filter(bad);
  if (!worse.length) return { ok: true, text: okText };
  const n = reps.length === 1 ? 'The rep' : worse.length === reps.length ? `All ${reps.length} reps` : `${worse.length} of ${reps.length} reps`;
  return { ok: false, text: badText(n, worse[0]!), t: worse[0]!.at.t, reps: worse.map((r) => r.n), tip };
}

/** Front view when the shoulders sit well apart in the picture. */
const facing = (b: Body) => Math.abs(b.near.S.x - b.far.S.x) > 0.35 * Math.hypot(b.near.S.x - b.near.H.x, b.near.S.y - b.near.H.y);

const specs: Record<Movement, Spec> = {
  squat: {
    joint: 'Knee',
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => knee(b.near),
    // A phone video reads a standing knee at 150 to 160 degrees, rarely straight; 145 still sits well above the work zone.
    rest: (v) => v > 145,
    work: (v) => v < 125,
    extreme: 'min',
    rules: (reps) => {
      const out = [
        rule(reps, (r) => r.body.near.H.y < r.body.near.K.y - 0.03 && r.v > 90, 'Depth: every rep reached knee height.', (n) => `Depth: ${n} stopped short. Sit until your hip crease reaches knee height.`, 'Squat down to a low box or chair and touch it lightly on each rep. Lower the box over the weeks. If your heels lift, raise them on a small plate while your ankles loosen up.'),
        rule(reps, (r) => lean(r.body.near) > 55, 'Chest: you stayed tall at the bottom.', (n) => `Chest: ${n} tipped forward at the bottom. Brace, and push your knees out to stay upright.`, 'Hold a light weight against your chest, as in a goblet squat: it pulls you upright. Pause 2 seconds at the bottom with your chest up.'),
      ];
      if (reps.some((r) => facing(r.body)))
        out.push(
          rule(
            reps.filter((r) => facing(r.body)),
            (r) => Math.abs(r.body.near.K.x - r.body.far.K.x) < 0.8 * Math.abs(r.body.near.A.x - r.body.far.A.x),
            'Knees: they tracked over your feet.',
            (n) => `Knees: in ${n.toLowerCase()} they caved in at the bottom. Push them out over your toes.`,
            'Loop a light band just above your knees and press out against it on every rep. Turn your toes out a little.',
          ),
        );
      return out;
    },
  },
  deadlift: {
    joint: 'Hip',
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => hip(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 135,
    extreme: 'max',
    rules: (reps) => [
      rule(reps, (r) => r.v < 165, 'Lockout: you stood fully tall at the top.', (n) => `Lockout: ${n} ended with the hips short of straight. Squeeze your glutes and stand tall.`, 'Hold the top for 1 second with your glutes squeezed hard. Hip thrusts build the strength to finish.'),
      rule(
        reps,
        (r) => knee(r.start.near) > 165,
        'Knees: bent at the start, so the legs drive the lift.',
        (n) => `Knees: ${n} started with straight legs. Bend them to reach the bar, or call it a Romanian deadlift.`,
        'Set up with your shins touching the bar and your hips between your knees and shoulders. Practise the start from blocks first.',
      ),
    ],
  },
  'push-up': {
    joint: 'Elbow',
    need: ['S', 'E', 'W', 'H', 'A'],
    signal: (b) => elbow(b.near),
    rest: (v) => v > 150,
    work: (v) => v < 110,
    extreme: 'min',
    rules: (reps) => {
      const line = (b: Side) => angle(b.S, b.H, b.A);
      const worst = (r: Rep) => r.frames.reduce((w, f) => (line(f.body.near) < line(w.near) ? f.body : w), r.body);
      return [
        rule(reps, (r) => r.v > 100, 'Depth: your chest went low on every rep.', (n) => `Depth: ${n} stopped high. Lower until your elbows pass 90 degrees.`, 'Lower for a slow count of 3. If you cannot reach the bottom yet, put your hands on a bench and lower the bench over the weeks.'),
        rule(reps, (r) => line(worst(r).near) < 160, 'Body line: straight from shoulders to ankles.', (n, first) => {
          const b = worst(first).near;
          const lineY = b.S.y + ((b.A.y - b.S.y) * (b.H.x - b.S.x)) / (b.A.x - b.S.x || 1e-6);
          return b.H.y > lineY
            ? `Body line: in ${n.toLowerCase()} your hips sagged. Squeeze your glutes and brace your stomach.`
            : `Body line: in ${n.toLowerCase()} your hips piked up. Lower them into one straight line.`;
        }, 'Hold a plank for 30 seconds with your glutes squeezed and your stomach braced. Do fewer reps and keep each one straight.'),
      ];
    },
  },
  'overhead-press': {
    joint: 'Elbow',
    need: ['S', 'E', 'W', 'H', 'K'],
    signal: (b) => elbow(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 150,
    extreme: 'max',
    rules: (reps) => [
      rule(reps, (r) => r.v < 160 || r.body.near.W.y > r.body.nose.y, 'Lockout: arms straight, bar over your head.', (n) => `Lockout: ${n} stopped short. Press until your arms are straight above your head.`, 'Finish with your head through your arms and the weight over the middle of your feet. Drop the weight until every rep locks out.'),
      rule(reps, (r) => hip(r.body.near) < 160, 'Lean: your body stayed stacked under the bar.', (n) => `Lean: ${n} leaned back at the top. Squeeze your glutes and brace, so your lower back stays out of it.`, 'Keep your ribs down and your glutes tight. A seated press or a split stance makes leaning back harder.'),
    ],
  },
  lunge: {
    joint: 'Knee',
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => Math.min(knee(b.near), knee(b.far)),
    rest: (v) => v > 155,
    work: (v) => v < 120,
    extreme: 'min',
    rules: (reps) => [
      rule(reps, (r) => r.v > 100, 'Depth: your front knee reached about 90 degrees.', (n) => `Depth: ${n} stayed high. Drop the back knee until the front knee is near 90 degrees.`, 'Lower the back knee to just above the floor. Hold a wall or a chair for balance until it feels steady.'),
      rule(reps, (r) => lean(r.body.near) > 30, 'Torso: tall through every rep.', (n) => `Torso: ${n} leaned forward. Keep your chest up and your weight over the front foot.`, 'Take a longer step, keep your eyes forward and your hands on your hips.'),
    ],
  },
  jab: {
    joint: 'Elbow',
    need: ['S', 'E', 'W'],
    signal: (b) => elbow(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 150,
    extreme: 'max',
    rules: (reps) => {
      // The rear hand is often hidden behind the body in a side view; judge only the reps where the model sees it.
      const seen = reps.filter((r) => (r.body.far.W.visibility ?? 1) >= SURE && (r.body.far.S.visibility ?? 1) >= SURE);
      return [
        rule(reps, (r) => r.v < 155, 'Extension: the jab reached full length.', (n) => `Extension: ${n} fell short. Let the arm reach full length, then snap it back.`, 'Turn the fist over and bring your shoulder up to your chin as the arm extends. Shadowbox slowly first, then speed up.'),
        ...(seen.length
          ? [rule(seen, (r) => r.body.far.W.y > r.body.far.S.y + 0.03, 'Rear hand: it stayed up by your chin.', (n) => `Rear hand: in ${n.toLowerCase()} it dropped. Keep it glued to your chin while you jab.`, 'Touch your rear fist to your cheek before every jab. Drill it in front of a mirror.')]
          : []),
      ];
    },
  },
};

function sideOf(pose: Point[], side: 'left' | 'right'): Side {
  const i = IDX[side];
  return { S: pose[i.S]!, E: pose[i.E]!, W: pose[i.W]!, H: pose[i.H]!, K: pose[i.K]!, A: pose[i.A]! };
}

/** The side to read: for the jab the punching arm (the wrist that reaches furthest), else the side the camera sees best. */
function pickSide(m: Movement, frames: Frame[]): 'left' | 'right' {
  const score = (side: 'left' | 'right') =>
    frames.reduce((sum, f) => {
      if (!f.pose) return sum;
      const s = sideOf(f.pose, side);
      return sum + (m === 'jab' ? Math.abs(s.W.x - s.S.x) : Object.values(s).reduce((a, p) => a + (p.visibility ?? 1), 0));
    }, 0);
  return score('right') > score('left') ? 'right' : 'left';
}

export function analyse(m: Movement, frames: Frame[]): Report {
  const spec = specs[m];
  const sideName = pickSide(m, frames);
  const seen: { t: number; body: Body; frame: Frame }[] = [];
  for (const f of frames) {
    if (!f.pose) continue;
    const near = sideOf(f.pose, sideName);
    if (!spec.need.every((k) => (near[k].visibility ?? 1) >= SURE)) continue;
    seen.push({ t: f.t, frame: f, body: { near, far: sideOf(f.pose, sideName === 'left' ? 'right' : 'left'), nose: f.pose[0]! } });
  }
  if (!frames.length || seen.length < 0.6 * frames.length)
    return { error: `We could not see your whole body in most of the video. Film from 2 to 3 metres away, side on to the camera, with your whole body in frame.` };

  const reps: Rep[] = [];
  let phase: 'start' | 'rest' | 'work' = 'start';
  let current: Rep | null = null;
  let resting: Body | null = null;
  let restT = 0;
  for (const s of seen) {
    const v = spec.signal(s.body);
    if (phase !== 'work') {
      if (spec.rest(v)) {
        phase = 'rest';
        resting = s.body;
        restT = s.t;
      } else if (phase === 'rest' && spec.work(v)) {
        phase = 'work';
        current = { n: reps.length + 1, from: restT, to: 0, at: s.frame, body: s.body, v, start: resting!, frames: [] };
      }
    } else if (spec.rest(v)) {
      reps.push({ ...current!, to: s.t });
      phase = 'rest';
      resting = s.body;
      restT = s.t;
      current = null;
    }
    if (current) {
      current.frames.push({ t: s.t, body: s.body });
      if (spec.extreme === 'min' ? v < current.v : v > current.v) Object.assign(current, { at: s.frame, body: s.body, v });
    }
  }
  if (!reps.length) return { error: `No reps found. Start in the starting position, film at least one full rep, and stay side on to the camera with your whole body in frame.` };
  const findings = spec.rules(reps);
  const perRep = reps.map((r) => ({ n: r.n, t: r.at.t, angle: Math.round(r.v), seconds: Math.round((r.to - r.from) * 10) / 10, faults: findings.filter((f) => f.reps?.includes(r.n)).map((f) => f.text.split(':')[0]!) }));
  return { reps: reps.length, joint: spec.joint, good: perRep.filter((r) => !r.faults.length).length, perRep, findings };
}
