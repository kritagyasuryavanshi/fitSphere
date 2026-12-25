// The AI form check's rules: pose landmarks per frame in, reps and plain findings out.
// Pure code with no MediaPipe import, so it is tested without a browser. The video never leaves the phone.
// Image coordinates: x and y from 0 to 1, y grows downwards. Landmark indices follow MediaPipe Pose (33 points).

export type Point = { x: number; y: number; visibility?: number };
export type Frame = { t: number; pose: Point[] | null };
export type Movement = 'squat' | 'deadlift' | 'push-up' | 'overhead-press' | 'lunge' | 'jab' | 'romanian-deadlift' | 'glute-bridge' | 'kettlebell-swing' | 'cross' | 'lead-hook' | 'dumbbell-row' | 'bicep-curl' | 'plank' | 'stance-guard';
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
/** One rep: its number, the time of its deepest point, the joint angle there, the seconds of its two halves (see phaseNames), and its faults ("Depth"). from and to: when it left and came back to the rest position, in seconds. */
export type RepResult = { n: number; t: number; from: number; to: number; angle: number; phases: [number, number]; faults: string[]; notes: RepNote[]; best?: true };
/**
 * Which moment of a rep fell short, in plain words: "Bottom: stopped above knee height". label is the fault ("Depth"), moment where
 * in the rep it showed ("Bottom"), t the second to show for it. best marks the rep to copy: clean, and the furthest range of the clean ones.
 */
export type RepNote = { label: string; moment: string; text: string; t: number };
/** The lifting half (the phase named Up) of the first and last clear reps, in seconds, when it changed by 15% or more. */
export type Slowdown = { firstRep: number; lastRep: number; first: number; last: number; pct: number };
/**
 * hold: a held position, not reps. Then reps is the seconds held in position and good the seconds with no fault; perRep is empty.
 * unclear: reps the camera did not see well enough to judge (a gap over 0.30 s, or under 80% of the frames in a half). They get no
 * verdict and stay out of reps, good and every finding; their numbers keep the video's order, so rep 3 is still the third rep.
 */
/** frames: how many frames showed every joint the movement needs (seen) out of all frames read (total). */
export type Report =
  | { reps: number; good: number; joint: string; phaseNames: [string, string]; perRep: RepResult[]; findings: Finding[]; unclear: number[]; hold?: true; frames: { seen: number; total: number }; slowdown?: Slowdown }
  | { error: string };

/** Changes when the rules change, so a stored test clip names the checker that read it. */
export const CHECKER_VERSION = '2026-12-10.trust';

/**
 * calibrated: the check got at least 5 of 6 real clips right (D4 in docs/memory/decision-movement-cards.md). Athletes see only
 * calibrated movements; admins see all, to film the clips. camera: how to film it.
 */
/** film: the faulty clips to act out for calibration, one per fault the check names. */
/** anyView: the rules read it from either side, so the setup check does not stop a front view. */
export type MovementInfo = { id: Movement; name: string; slugs: string[]; camera: 'side' | 'front'; calibrated: boolean; hold?: true; film?: string[]; anyView?: true };

// Every movement is filmed side on: it shows depth, lockout and body line, and a jab crosses the picture.
export const movements: MovementInfo[] = [
  { id: 'squat', name: 'Squat', slugs: ['barbell-squat', 'bodyweight-squat', 'goblet-squat', 'front-barbell-squat', 'dumbbell-squat'], camera: 'side', calibrated: true, anyView: true },
  { id: 'deadlift', name: 'Deadlift', slugs: ['barbell-deadlift', 'sumo-deadlift'], camera: 'side', calibrated: true },
  { id: 'push-up', name: 'Push-up', slugs: ['pushups', 'push-ups-with-feet-elevated', 'push-ups-close-triceps-position'], camera: 'side', calibrated: true },
  { id: 'overhead-press', name: 'Overhead press', slugs: ['standing-military-press', 'standing-dumbbell-press'], camera: 'side', calibrated: true },
  { id: 'lunge', name: 'Lunge', slugs: ['bodyweight-walking-lunge', 'dumbbell-lunges', 'barbell-lunge'], camera: 'side', calibrated: true },
  // A jab straight at the camera foreshortens and would look short; side on, it crosses the picture.
  // The jab lesson card (/learn/boxing/jab) links here too.
  { id: 'jab', name: 'Jab', slugs: ['jab'], camera: 'side', calibrated: true },
  { id: 'romanian-deadlift', name: 'Romanian deadlift', slugs: ['romanian-deadlift', 'stiff-legged-dumbbell-deadlift'], camera: 'side', calibrated: false, film: ['Stop the hinge well above the knees', 'Bend the knees into a squat at the bottom', 'Stand up with the hips still bent'] },
  { id: 'glute-bridge', name: 'Glute bridge', slugs: ['glute-bridge', 'butt-lift-bridge', 'barbell-glute-bridge'], camera: 'side', calibrated: false, film: ['Stop the hips below the line from knees to shoulders', 'Arch the lower back past the line at the top', 'Mix: one short rep, two good'] },
  { id: 'kettlebell-swing', name: 'Kettlebell swing', slugs: ['kettlebell-swing', 'one-arm-kettlebell-swings'], camera: 'side', calibrated: false, film: ['Squat the bell down instead of hinging', 'Stop the hips short of straight at the top', 'Swing the bell above your head'] },
  { id: 'cross', name: 'Cross', slugs: ['cross'], camera: 'side', calibrated: false, film: ['Stop the punch short of full length', 'Drop the lead hand as you throw', 'Lunge the head past the front knee'] },
  // A hook travels across the body, towards the camera in a side view: film it from the front.
  { id: 'lead-hook', name: 'Lead hook', slugs: ['lead-hook'], camera: 'front', calibrated: false, film: ['Keep the elbow low, like a shovel hook', 'Swing the arm out nearly straight', 'Drop the rear hand as you hook'] },
  { id: 'dumbbell-row', name: 'Dumbbell row', slugs: ['dumbbell-row', 'one-arm-dumbbell-row', 'bent-over-two-dumbbell-row'], camera: 'side', calibrated: false, film: ['Stop the elbow below your back', 'Jerk the back up to move the weight', 'Mix: one short pull, two good'] },
  { id: 'plank', name: 'Plank', slugs: ['plank', 'plank-variations'], camera: 'side', calibrated: false, hold: true, film: ['Let the hips sag for 10 seconds', 'Pike the hips up for 10 seconds', 'Mix: 10 seconds straight, then sag'] },
  { id: 'stance-guard', name: 'Stance and guard', slugs: ['stance', 'guard'], camera: 'front', calibrated: false, hold: true, film: ['Drop one hand to the chest', 'Flare both elbows out', 'Stand with the feet together'] },
  { id: 'bicep-curl', name: 'Bicep curl', slugs: ['dumbbell-curl', 'dumbbell-bicep-curl', 'dumbbell-alternate-bicep-curl', 'barbell-curl'], camera: 'side', calibrated: false, film: ['Stop halfway up', 'Let the elbow drift forward', 'Swing the body to lift the weight'] },
];

/** The movements a person may pick: admins see the ones still waiting for calibration too. */
export function movementsFor(admin: boolean): MovementInfo[] {
  return admin ? movements : movements.filter((m) => m.calibrated);
}

/** The checker movement for an exercise reference page, if the checker covers it. */
export function movementFor(slug: string): Movement | undefined {
  return movements.find((m) => m.calibrated && m.slugs.includes(slug))?.id;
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

/**
 * at/body/v: the rep's extreme frame. start: the last frame before the rep left the rest zone.
 * after: the rest frames that follow the rep, up to the next one, with the most rested of them (the lockout, the top of a swing).
 */
/** restV: the most rested reading before the rep, for the minimum swing. */
type Rep = { n: number; from: number; to: number; at: Frame; body: Body; v: number; restV: number; start: Body; frames: { t: number; body: Body }[]; after: { v: number; body: Body }; afterFrames: Body[] };

type Spec = {
  need: Key[];
  /** The fault labels its rules name, in their order (the text before the colon). */
  faults: string[];
  /** The joint the signal reads, for the per-rep numbers. */
  joint: string;
  /** The two halves of a rep: leaving the rest position, then coming back. */
  phases: [string, string];
  /** The first half lowers the body under load, so its speed is judged. */
  tempo?: true;
  /** The number that rises and falls once per rep. */
  signal: (b: Body) => number;
  /** A rep leaves the rest zone, reaches the work zone, and comes back. */
  rest: (v: number) => boolean;
  work: (v: number) => boolean;
  extreme: 'min' | 'max';
  rules: (reps: Rep[]) => Finding[];
  /** Per frame, how strongly a side is the one to read; the side with the higher total wins. Default: how well the camera sees it. */
  pick?: (s: Side) => number;
  /** The signal in degrees, for the minimum swing. Default: it already is degrees. */
  deg?: (v: number) => number;
  /** Per fault label, where in the rep it shows and what went wrong in that rep, for the rep-by-rep notes. */
  notes: Record<string, Note>;
};

/**
 * start: the rep leaving the rest position. turn: its turning point (the bottom of a squat, the full reach of a punch).
 * end: back at rest (the lockout after a hinge). first, second: the middle of each half.
 */
type When = 'start' | 'turn' | 'end' | 'first' | 'second';
type Note = [when: When, moment: string, text: string | ((r: Rep) => string)];
const whenT = (r: Rep, w: When) => ({ start: r.from, turn: r.at.t, end: r.to, first: (r.from + r.at.t) / 2, second: (r.at.t + r.to) / 2 })[w];

/** One finding over all reps: ok when no rep is bad; otherwise names how many and points at the first bad one. */
function rule(reps: Rep[], bad: (r: Rep) => boolean, okText: string, badText: (count: string, first: Rep) => string, tip: string): Finding {
  const worse = reps.filter(bad);
  if (!worse.length) return { ok: true, text: okText };
  const n = reps.length === 1 ? 'The rep' : worse.length === reps.length ? `All ${reps.length} reps` : `${worse.length} of ${reps.length} reps`;
  return { ok: false, text: badText(n, worse[0]!), t: worse[0]!.at.t, reps: worse.map((r) => r.n), tip };
}

/** Front view when the shoulders sit well apart in the picture. */
const facing = (b: Body) => Math.abs(b.near.S.x - b.far.S.x) > 0.35 * Math.hypot(b.near.S.x - b.near.H.x, b.near.S.y - b.near.H.y);

/** How far the hip sits below (+) or above (-) the shoulder-to-knee line, in the picture's height. */
const hipDrop = (b: Side) => b.H.y - (b.S.y + ((b.K.y - b.S.y) * (b.H.x - b.S.x)) / (b.K.x - b.S.x || 1e-6));

/** Push-up body line: the angle at the hip from shoulders to ankles, read at the rep's least straight frame; and whether the hips sit below the line. */
const pushLine = (b: Side) => angle(b.S, b.H, b.A);
const pushWorst = (r: Rep) => r.frames.reduce((w, f) => (pushLine(f.body.near) < pushLine(w.near) ? f.body : w), r.body);
const pushSag = (b: Side) => b.H.y > b.S.y + ((b.A.y - b.S.y) * (b.H.x - b.S.x)) / (b.A.x - b.S.x || 1e-6);
/** The bell's highest point between swings: the wrist highest in the picture. */
const bellHigh = (r: Rep) => r.afterFrames.reduce((w, b) => (b.near.W.y < w.near.W.y ? b : w), r.after.body);

// Crossing the detection zone ends a rep, but doesn't by itself show full extension.
// Use the most extended observed position on each side of the rep, never infer 180 degrees.
function fullReturn(reps: Rep[], joint: string) {
  return rule(reps, (r) => Math.min(r.restV,r.after.v) < 165,
    'Range: full extension was visible at both ends.',
    (n) => `Range: ${n} started or ended short of full ${joint} extension.`,
    'Show the full start and finish in the frame. Use your comfortable range without forcing the joint.');
}

const specs: Record<Exclude<Movement, 'plank' | 'stance-guard'>, Spec> = {
  squat: {
    faults: ['Depth', 'Chest', 'Knees'],
    joint: 'Knee',
    phases: ['Down', 'Up'],
    tempo: true,
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => knee(b.near),
    // A real phone clip read standing knees at 164 to 169 degrees and a quarter squat at 132: count the quarter squat, so Depth can flag it.
    rest: (v) => v > 155,
    work: (v) => v < 140,
    extreme: 'min',
    notes: { Depth: ['turn', 'Bottom', 'stopped above knee height'], Chest: ['turn', 'Bottom', 'chest tipped forward'], Knees: ['turn', 'Bottom', 'knees caved in'] },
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
    faults: ['Lockout', 'Knees'],
    joint: 'Hip',
    phases: ['Up', 'Down'],
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => hip(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 135,
    extreme: 'max',
    notes: { Lockout: ['turn', 'Top', 'hips short of straight'], Knees: ['start', 'Start', 'legs straight as you pulled'] },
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
    faults: ['Depth', 'Body line'],
    joint: 'Elbow',
    phases: ['Down', 'Up'],
    tempo: true,
    need: ['S', 'E', 'W', 'H', 'A'],
    signal: (b) => elbow(b.near),
    rest: (v) => v > 150,
    work: (v) => v < 110,
    extreme: 'min',
    notes: { Depth: ['turn', 'Bottom', 'elbows stopped above 90 degrees'], 'Body line': ['turn', 'Through the rep', (r) => (pushSag(pushWorst(r).near) ? 'hips sagged' : 'hips piked up')] },
    rules: (reps) => {
      const line = pushLine;
      const worst = pushWorst;
      return [
        rule(reps, (r) => r.v > 100, 'Depth: your chest went low on every rep.', (n) => `Depth: ${n} stopped high. Lower until your elbows pass 90 degrees.`, 'Lower for a slow count of 3. If you cannot reach the bottom yet, put your hands on a bench and lower the bench over the weeks.'),
        rule(reps, (r) => line(worst(r).near) < 160, 'Body line: straight from shoulders to ankles.', (n, first) => {
          return pushSag(worst(first).near)
            ? `Body line: in ${n.toLowerCase()} your hips sagged. Squeeze your glutes and brace your stomach.`
            : `Body line: in ${n.toLowerCase()} your hips piked up. Lower them into one straight line.`;
        }, 'Hold a plank for 30 seconds with your glutes squeezed and your stomach braced. Do fewer reps and keep each one straight.'),
      ];
    },
  },
  'overhead-press': {
    faults: ['Lockout', 'Lean'],
    joint: 'Elbow',
    phases: ['Up', 'Down'],
    need: ['S', 'E', 'W', 'H', 'K'],
    signal: (b) => elbow(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 150,
    extreme: 'max',
    notes: { Lockout: ['turn', 'Top', 'arms short of straight overhead'], Lean: ['turn', 'Top', 'leaned back'] },
    rules: (reps) => [
      rule(reps, (r) => r.v < 160 || r.body.near.W.y > r.body.nose.y, 'Lockout: arms straight, bar over your head.', (n) => `Lockout: ${n} stopped short. Press until your arms are straight above your head.`, 'Finish with your head through your arms and the weight over the middle of your feet. Drop the weight until every rep locks out.'),
      rule(reps, (r) => hip(r.body.near) < 160, 'Lean: your body stayed stacked under the bar.', (n) => `Lean: ${n} leaned back at the top. Squeeze your glutes and brace, so your lower back stays out of it.`, 'Keep your ribs down and your glutes tight. A seated press or a split stance makes leaning back harder.'),
    ],
  },
  lunge: {
    faults: ['Depth', 'Torso'],
    joint: 'Knee',
    phases: ['Down', 'Up'],
    tempo: true,
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => Math.min(knee(b.near), knee(b.far)),
    rest: (v) => v > 155,
    work: (v) => v < 120,
    extreme: 'min',
    notes: { Depth: ['turn', 'Bottom', 'front knee stayed above 90 degrees'], Torso: ['turn', 'Bottom', 'leaned forward'] },
    rules: (reps) => [
      rule(reps, (r) => r.v > 100, 'Depth: your front knee reached about 90 degrees.', (n) => `Depth: ${n} stayed high. Drop the back knee until the front knee is near 90 degrees.`, 'Lower the back knee to just above the floor. Hold a wall or a chair for balance until it feels steady.'),
      rule(reps, (r) => lean(r.body.near) > 30, 'Torso: tall through every rep.', (n) => `Torso: ${n} leaned forward. Keep your chest up and your weight over the front foot.`, 'Take a longer step, keep your eyes forward and your hands on your hips.'),
    ],
  },
  'romanian-deadlift': {
    faults: ['Depth', 'Knees', 'Lockout'],
    joint: 'Hip',
    phases: ['Down', 'Up'],
    tempo: true,
    need: ['S', 'H', 'K', 'A'],
    signal: (b) => hip(b.near),
    rest: (v) => v > 155,
    work: (v) => v < 135,
    extreme: 'min',
    notes: { Depth: ['turn', 'Bottom', 'weight stopped above your knees'], Knees: ['turn', 'Bottom', 'knees bent into a squat'], Lockout: ['end', 'Top', 'hips short of straight'] },
    rules: (reps) => [
      rule(reps, (r) => r.v > 110, 'Depth: you hinged until your back was near flat.', (n) => `Depth: ${n} stopped short. Push your hips further back until the weight passes your knees.`, 'Stand a foot in front of a wall and push your hips back to touch it on each rep. Move a little further away over the weeks.'),
      rule(reps, (r) => knee(r.body.near) < 140, 'Knees: soft and still, so the hips did the work.', (n) => `Knees: ${n} bent into a squat at the bottom. Keep a soft knee and send the hips back instead.`, 'Fix the knee bend at the start and keep it the same all the way down. Think "hips back", not "chest down".'),
      rule(reps, (r) => r.after.v < 168, 'Lockout: you stood fully tall between reps.', (n) => `Lockout: ${n} ended with the hips short of straight. Squeeze your glutes and stand tall.`, 'Pause 1 second at the top of each rep with your glutes squeezed.'),
    ],
  },
  'glute-bridge': {
    faults: ['Lockout', 'Lower back'],
    joint: 'Hip',
    phases: ['Up', 'Down'],
    need: ['S', 'H', 'K'],
    signal: (b) => hip(b.near),
    rest: (v) => v < 145,
    work: (v) => v > 155,
    extreme: 'max',
    notes: { Lockout: ['turn', 'Top', 'hips stopped below the line'], 'Lower back': ['turn', 'Top', 'lower back arched past the line'] },
    rules: (reps) => {
      // The highest hip of the rep, not the straightest angle: an arch also reads near straight.
      const peak = (r: Rep) => r.frames.reduce((h, f) => Math.min(h, hipDrop(f.body.near)), hipDrop(r.body.near));
      return [
        rule(reps, (r) => peak(r) > 0.03, 'Lockout: your hips reached one line from knees to shoulders.', (n) => `Lockout: ${n} stopped below the line. Drive through your heels until knees, hips and shoulders line up.`, 'Hold the top for 2 seconds and squeeze your glutes hard. Bring your heels a little closer if you feel it in your hamstrings.'),
        rule(reps, (r) => peak(r) < -0.03, 'Lower back: your hips stopped at the line, with no arch.', (n) => `Lower back: ${n} arched past the line. Tuck your ribs down and stop when your body is straight.`, 'Keep your ribs pulled down and your chin tucked. The top is a straight line, not a bridge shape.'),
      ];
    },
  },
  'kettlebell-swing': {
    faults: ['Hinge', 'Hips', 'Bell'],
    joint: 'Hip',
    phases: ['Down', 'Up'],
    need: ['S', 'E', 'W', 'H', 'K', 'A'],
    signal: (b) => hip(b.near),
    rest: (v) => v > 155,
    work: (v) => v < 130,
    extreme: 'min',
    notes: { Hinge: ['turn', 'Bottom', 'squatted instead of hinging'], Hips: ['end', 'Top', 'hips short of straight'], Bell: ['end', 'Top', (r) => (bellHigh(r).near.W.y < bellHigh(r).nose.y ? 'bell went above your head' : 'bell stayed low')] },
    rules: (reps) => {
      const high = bellHigh;
      return [
        rule(reps, (r) => knee(r.body.near) < 135, 'Hinge: your hips went back, not down.', (n) => `Hinge: ${n} turned into a squat. Push your hips back and keep your shins near upright.`, 'Practise the hinge with no bell: hands on your hips, push them back to touch a wall behind you.'),
        rule(reps, (r) => r.after.v < 168, 'Hips: they snapped to straight at the top.', (n) => `Hips: ${n} did not finish. Snap your hips forward and squeeze your glutes at the top.`, 'Stand tall like a plank at the top of every swing. A lighter bell makes the snap easier to feel.'),
        rule(
          reps,
          (r) => {
            const b = high(r);
            return b.near.W.y < b.nose.y || b.near.W.y > b.near.S.y + 0.12;
          },
          'Bell: it floated to about chest height.',
          (n, first) =>
            high(first).near.W.y < high(first).nose.y
              ? `Bell: in ${n.toLowerCase()} it went above your head. Let your hips set the height and stop at your chest.`
              : `Bell: in ${n.toLowerCase()} it stayed low. Drive your hips harder, not your arms.`,
          'Your arms only guide the bell. The hip snap sends it to chest height.',
        ),
      ];
    },
  },
  jab: {
    faults: ['Extension', 'Rear hand'],
    joint: 'Elbow',
    phases: ['Out', 'Back'],
    need: ['S', 'E', 'W'],
    pick: (s) => Math.abs(s.W.x - s.S.x),
    signal: (b) => elbow(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 150,
    extreme: 'max',
    notes: { Extension: ['turn', 'Full reach', 'arm short of full length'], 'Rear hand': ['turn', 'Full reach', 'rear hand dropped from your chin'] },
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
  cross: {
    faults: ['Extension', 'Lead hand', 'Balance'],
    joint: 'Elbow',
    phases: ['Out', 'Back'],
    need: ['S', 'E', 'W', 'H'],
    // The rear hand throws: the wrist that reaches furthest from its shoulder.
    pick: (s) => Math.abs(s.W.x - s.S.x),
    signal: (b) => elbow(b.near),
    rest: (v) => v < 100,
    work: (v) => v > 150,
    extreme: 'max',
    notes: { Extension: ['turn', 'Full reach', 'arm short of full length'], 'Lead hand': ['turn', 'Full reach', 'lead hand dropped from your chin'], Balance: ['turn', 'Full reach', 'head lunged past your feet'] },
    rules: (reps) => {
      const seen = reps.filter((r) => (r.body.far.W.visibility ?? 1) >= SURE && (r.body.far.S.visibility ?? 1) >= SURE);
      return [
        rule(reps, (r) => r.v < 155, 'Extension: the cross reached full length.', (n) => `Extension: ${n} fell short. Turn your rear hip and heel to reach full length.`, 'Pivot on the ball of your rear foot as you throw, like squashing a bug. The turn adds the reach, not a lean.'),
        ...(seen.length
          ? [rule(seen, (r) => r.body.far.W.y > r.body.far.S.y + 0.03, 'Lead hand: it stayed up by your chin.', (n) => `Lead hand: in ${n.toLowerCase()} it dropped. Keep it up to guard your chin while the cross goes out.`, 'Touch your lead glove to your cheek before every cross. Drill it slowly in front of a mirror.')]
          : []),
        rule(reps, (r) => lean(r.body.near) > 22, 'Balance: your head stayed over your feet.', (n) => `Balance: ${n} lunged forward. Stay over your feet and let the hip turn give the reach.`, 'Shadowbox with a line on the floor: your head should not pass your front knee.'),
      ];
    },
  },
  'lead-hook': {
    faults: ['Elbow', 'Arm', 'Rear hand'],
    joint: 'Elbow height',
    phases: ['Out', 'Back'],
    need: ['S', 'E', 'W'],
    // Facing the camera, the punching elbow is the one that rises towards shoulder height.
    pick: (s) => s.S.y - s.E.y,
    // How far the elbow hangs below the shoulder, in upper-arm lengths: about 1 in guard, 0 at shoulder height.
    signal: (b) => (b.near.E.y - b.near.S.y) / (Math.hypot(b.near.E.x - b.near.S.x, b.near.E.y - b.near.S.y) || 1e-6),
    rest: (v) => v > 0.6,
    work: (v) => v < 0.45,
    // The signal is the cosine of the upper arm's angle from hanging straight down.
    deg: (v) => (Math.acos(Math.max(-1, Math.min(1, v))) * 180) / Math.PI,
    extreme: 'min',
    notes: { Elbow: ['turn', 'Impact', 'elbow stayed low'], Arm: ['turn', 'Impact', 'arm swung out too straight'], 'Rear hand': ['turn', 'Impact', 'rear hand dropped from your chin'] },
    rules: (reps) => {
      const seen = reps.filter((r) => (r.body.far.W.visibility ?? 1) >= SURE && (r.body.far.S.visibility ?? 1) >= SURE);
      return [
        rule(reps, (r) => r.v > 0.25, 'Elbow: it rose to shoulder height.', (n) => `Elbow: ${n} stayed low. Lift the elbow level with your fist and shoulder.`, 'Throw the hook slowly with your forearm flat, like resting it on a table at shoulder height.'),
        rule(reps, (r) => elbow(r.body.near) > 130, 'Arm: bent at about 90 degrees.', (n) => `Arm: ${n} swung out too straight. Keep the elbow bent about 90 degrees and turn your body.`, 'Lock the arm shape and turn your lead hip and foot: the punch comes from the turn, not the arm.'),
        ...(seen.length
          ? [rule(seen, (r) => r.body.far.W.y > r.body.far.S.y, 'Rear hand: it stayed up by your chin.', (n) => `Rear hand: in ${n.toLowerCase()} it dropped. Keep it glued to your chin while you hook.`, 'Keep your rear glove touching your cheek on every hook. Drill it in front of a mirror.')]
          : []),
      ];
    },
  },
  'dumbbell-row': {
    faults: ['Pull', 'Back'],
    joint: 'Elbow',
    phases: ['Up', 'Down'],
    need: ['S', 'E', 'W', 'H'],
    signal: (b) => elbow(b.near),
    rest: (v) => v > 150,
    work: (v) => v < 110,
    extreme: 'min',
    notes: { Pull: ['turn', 'Top', 'elbow stopped below your back'], Back: ['first', 'Way up', 'back jerked up to move the weight'] },
    rules: (reps) => [
      rule(reps, (r) => r.body.near.E.y > r.body.near.S.y + 0.02, 'Pull: your elbow came up past your back.', (n) => `Pull: ${n} stopped short. Drive your elbow up past your back, towards your hip.`, 'Pause 1 second at the top with your shoulder blade squeezed back. Drop the weight until you can.'),
      rule(reps, (r) => Math.abs(lean(r.body.near) - lean(r.start.near)) > 15, 'Back: it stayed still while the arm worked.', (n) => `Back: ${n} jerked up to move the weight. Keep your back still and let the arm pull.`, 'Rest your free hand and knee on a bench to hold your back still. Use a lighter dumbbell.'),
    ],
  },
  'bicep-curl': {
    faults: ['Range', 'Elbow', 'Swing', 'Bottom'],
    joint: 'Elbow',
    phases: ['Up', 'Down'],
    tempo: true,
    need: ['S', 'E', 'W', 'H'],
    signal: (b) => elbow(b.near),
    rest: (v) => v > 140,
    work: (v) => v < 90,
    extreme: 'min',
    notes: { Range: ['turn', 'Top', 'stopped short of the top'], Elbow: ['turn', 'Top', 'elbow drifted forward'], Swing: ['first', 'Way up', 'body swung to lift the weight'], Bottom: ['end', 'Bottom', 'arm not straight before the next rep'] },
    rules: (reps) => {
      /** Degrees the upper arm leans away from hanging straight down. */
      const drift = (s: Side) => (Math.atan2(Math.abs(s.E.x - s.S.x), s.E.y - s.S.y) * 180) / Math.PI;
      return [
        rule(reps, (r) => r.v > 65, 'Range: you curled all the way up.', (n) => `Range: ${n} stopped short. Curl until your forearm nearly touches your upper arm.`, 'Use a lighter weight and squeeze at the top for 1 second.'),
        rule(reps, (r) => drift(r.body.near) > 25, 'Elbow: it stayed pinned by your side.', (n) => `Elbow: in ${n.toLowerCase()} it drifted forward. Keep it by your side so the biceps do the work.`, 'Curl with your back against a wall, or press your elbow lightly into your side.'),
        rule(reps, (r) => r.frames.some((f) => Math.abs(lean(f.body.near) - lean(r.start.near)) > 10), 'Swing: your body stayed still.', (n) => `Swing: ${n} used a body swing. Stand tall and brace, and let only the forearm move.`, 'Lighten the weight until you can curl without rocking. Brace as if for a punch to the stomach.'),
        rule(reps, (r) => r.after.v < 160, 'Bottom: your arm straightened between reps.', (n) => `Bottom: ${n} started from a bent arm. Lower all the way until the arm is straight.`, 'Lower for a slow count of 2, all the way down, before the next rep.'),
      ];
    },
  },
};

// Phase 1 trust rules (docs/plans/form-check-roadmap.md): a rep needs this long in each half, and this much movement.
const PUNCHES: Movement[] = ['jab', 'cross', 'lead-hook'];
const MIN_SWING = 25; // degrees
const MAX_GAP = 0.3; // seconds between usable frames inside a rep

// Degrees a second: a controlled 2-second squat moves about 60, a drop 200 or more. Speed, not time, so a short shallow rep is not called a drop.
const FAST = 120;
const SPREAD = 20; // degrees between the best and worst rep before depth counts as uneven

/** Tempo: the joint closing faster than FAST on the way down means the body dropped instead of being lowered. */
function tempo(spec: Spec, reps: Rep[], halves: (r: Rep) => [number, number]): Finding[] {
  if (!spec.tempo) return [];
  const word = spec.phases[0].toLowerCase();
  const speed = (r: Rep) => Math.abs(spec.signal(r.start) - r.v) / Math.max(halves(r)[0], 0.1);
  return [
    rule(
      reps,
      (r) => speed(r) > FAST,
      `Tempo: you lowered under control on every rep.`,
      (n) => `Tempo: ${n} dropped ${word} too fast. Lower for about 2 seconds.`,
      `Count "one, two" on the way ${word} and pause for a moment at the bottom. Control builds more strength than speed, and it protects your joints.`,
    ),
  ];
}

/** Consistency: compare each rep's extreme angle; the worst rep is the one furthest from the best. */
function consistency(spec: Spec, reps: Rep[]): Finding[] {
  if (reps.length < 2) return [];
  const better = (a: number, b: number) => (spec.extreme === 'min' ? a < b : a > b);
  const best = reps.reduce((a, r) => (better(r.v, a.v) ? r : a));
  const worst = reps.reduce((a, r) => (better(a.v, r.v) ? r : a));
  const spread = Math.round(Math.abs(best.v - worst.v));
  if (spread < SPREAD) return [{ ok: true, text: `Consistency: every rep matched, within ${spread} degrees.` }];
  const last = worst === reps.at(-1);
  return [
    {
      ok: false,
      text: `Consistency: your ${spec.joint.toLowerCase()} angle varied by ${spread} degrees between reps. Rep ${worst.n}${last ? ', your last,' : ''} was the furthest off${last ? ', which often means fatigue' : ''}.`,
      t: worst.at.t,
      reps: [worst.n],
      tip: last
        ? 'End the set one rep earlier, while every rep still looks like your best one. Add reps as you get stronger.'
        : 'Pick a target you can hit on every rep, such as a box for squats, and match it each time.',
    },
  ];
}

/** A held position: when the body is in it, and per check whether a frame shows the fault. */
type Check = { bad: (b: Body) => boolean; okText: string; badText: (secs: number, total: number, first: Body) => string; tip: string };
type HoldSpec = { need: Key[]; pick?: Spec['pick']; inPosition: (b: Body) => boolean; checks: Check[] };

/** Degrees short of straight from shoulder through hip to ankle, and whether the hip sits below that line. */
const bodyLine = (s: Side) => ({ bend: 180 - angle(s.S, s.H, s.A), low: s.H.y > s.S.y + ((s.A.y - s.S.y) * (s.H.x - s.S.x)) / (s.A.x - s.S.x || 1e-6) });
const width = (b: Body) => Math.abs(b.near.S.x - b.far.S.x);

const holds: Record<'plank' | 'stance-guard', HoldSpec> = {
  plank: {
    need: ['S', 'H', 'A'],
    // In position: shoulder to ankle within 35 degrees of flat.
    inPosition: (b) => Math.abs(b.near.A.y - b.near.S.y) < Math.tan((35 * Math.PI) / 180) * Math.abs(b.near.A.x - b.near.S.x),
    checks: [
      {
        bad: (b) => bodyLine(b.near).bend > 15,
        okText: 'Hips: one straight line from shoulders to ankles.',
        badText: (secs, total, first) =>
          bodyLine(first.near).low
            ? `Hips: they sagged for ${secs} of ${total} seconds. Squeeze your glutes and lift them into line.`
            : `Hips: they piked up for ${secs} of ${total} seconds. Lower them into one straight line.`,
        tip: 'Squeeze your glutes and brace your stomach. Hold shorter sets, such as 3 of 20 seconds, and keep each one straight.',
      },
    ],
  },
  'stance-guard': {
    need: ['S', 'E', 'W', 'H', 'A'],
    inPosition: (b) => facing(b) && b.near.H.y > b.near.S.y && (b.far.S.visibility ?? 1) >= SURE && (b.far.W.visibility ?? 1) >= SURE,
    checks: [
      {
        bad: (b) => b.near.W.y > b.near.S.y || b.far.W.y > b.far.S.y,
        okText: 'Hands: both stayed up by your chin.',
        badText: (secs, total) => `Hands: one dropped below your shoulder for ${secs} of ${total} seconds. Keep both fists at your cheeks.`,
        tip: 'Touch your fists to your cheekbones. Shadowbox for 1 minute and check them in a mirror every few seconds.',
      },
      {
        bad: (b) => {
          const mid = (b.near.S.x + b.far.S.x) / 2;
          const out = (s: Side) => Math.abs(s.E.x - mid) - Math.abs(s.S.x - mid);
          return Math.max(out(b.near), out(b.far)) > 0.35 * Math.hypot(b.near.E.x - b.near.S.x, b.near.E.y - b.near.S.y);
        },
        okText: 'Elbows: tucked in to guard your body.',
        badText: (secs, total) => `Elbows: they flared out for ${secs} of ${total} seconds. Keep them in front of your ribs.`,
        tip: 'Hold a small towel between each elbow and your side while you shadowbox.',
      },
      {
        bad: (b) => (b.near.S.y + b.far.S.y) / 2 - b.nose.y > 0.6 * width(b),
        okText: 'Chin: tucked down behind your shoulder.',
        badText: (secs, total) => `Chin: it was up for ${secs} of ${total} seconds. Tuck it down and look through your eyebrows.`,
        tip: 'Hold a tennis ball under your chin while you shadowbox, without letting it drop.',
      },
      {
        bad: (b) => Math.abs(b.near.A.x - b.far.A.x) < 0.9 * width(b),
        okText: 'Feet: about shoulder width apart.',
        badText: (secs, total) => `Feet: they were too close for ${secs} of ${total} seconds. Stand with them about shoulder width apart.`,
        tip: 'Stand on two lines of tape, shoulder width apart, and step back to them after every combination.',
      },
    ],
  },
};

/** How long the body held the position, and for each check how many seconds it failed. Short wobbles under 1 second, or under 15% of the hold, pass. */
function analyseHold(spec: HoldSpec, frames: Frame[], sideName: 'left' | 'right'): Report {
  const seen = frames.flatMap((f) => {
    if (!f.pose) return [];
    const near = sideOf(f.pose, sideName);
    if (!spec.need.every((k) => (near[k].visibility ?? 1) >= SURE)) return [];
    return [{ t: f.t, body: { near, far: sideOf(f.pose, sideName === 'left' ? 'right' : 'left'), nose: f.pose[0]! } }];
  });
  if (!frames.length || seen.length < 0.6 * frames.length)
    return { error: 'We could not see your whole body in most of the video. Film from 2 to 3 metres away, with your whole body in frame.' };
  const step = frames.length > 1 ? (frames.at(-1)!.t - frames[0]!.t) / (frames.length - 1) : 0.1;
  const held = seen.filter((s) => spec.inPosition(s.body));
  const secs = (n: number) => Math.round(n * step);
  const total = secs(held.length);
  if (total < 3) return { error: 'No hold found. Get into position, then hold it still for at least 10 seconds with your whole body in frame.' };
  const findings: Finding[] = spec.checks.map((c) => {
    const bad = held.filter((s) => c.bad(s.body));
    if (bad.length * step < Math.max(1, 0.15 * total)) return { ok: true, text: c.okText };
    return { ok: false, text: c.badText(secs(bad.length), total, bad[0]!.body), t: bad[0]!.t, tip: c.tip };
  });
  const good = secs(held.filter((s) => !spec.checks.some((c) => c.bad(s.body))).length);
  return { hold: true, reps: total, good, joint: '', phaseNames: ['', ''], perRep: [], findings, unclear: [], frames: { seen: seen.length, total: frames.length } };
}

function sideOf(pose: Point[], side: 'left' | 'right'): Side {
  const i = IDX[side];
  return { S: pose[i.S]!, E: pose[i.E]!, W: pose[i.W]!, H: pose[i.H]!, K: pose[i.K]!, A: pose[i.A]! };
}

/** The side to read: the spec's pick (the punching arm), else the side the camera sees best. */
function pickSide(spec: Pick<Spec, 'pick'>, frames: Frame[]): 'left' | 'right' {
  const score = (side: 'left' | 'right') =>
    frames.reduce((sum, f) => {
      if (!f.pose) return sum;
      const s = sideOf(f.pose, side);
      return sum + (spec.pick ? spec.pick(s) : Object.values(s).reduce((a, p) => a + (p.visibility ?? 1), 0));
    }, 0);
  return score('right') > score('left') ? 'right' : 'left';
}

/** aspect: the video's width over its height. The model's x is a share of the width and y of the height, so x is scaled to match y before any angle. */
export type RepWindow = { n:number; from:number; turn:number; to:number; reason: 'sampling'|'tracking'|null };
export type SamplingAudit = { strictRange?: boolean; step:number; windows:RepWindow[]; side?:'left'|'right' };
export function analyse(m: Movement, raw: Frame[], aspect = 1, audit?: SamplingAudit): Report {
  const frames = aspect === 1 ? raw : raw.map((f) => ({ ...f, pose: f.pose && f.pose.map((p) => ({ ...p, x: p.x * aspect })) }));
  if (m === 'plank' || m === 'stance-guard') return analyseHold(holds[m], frames, pickSide(holds[m], frames));
  const spec = specs[m];
  const side = pickSide(spec,frames);
  if (audit) audit.side = side;
  const seen = bodies(spec, frames, side);
  if (!frames.length || seen.length < 0.6 * frames.length)
    return { error: `We could not see your whole body in most of the video. Film from 2 to 3 metres away, side on to the camera, with your whole body in frame.` };
  const reps = findReps(spec, seen, PUNCHES.includes(m) ? 0.2 : 0.3);
  if (!reps.length) return { error: `No reps found. Start in the starting position, film at least one full rep, and stay side on to the camera with your whole body in frame.` };
  const step = audit?.step || frameStep(raw);
  if (audit) audit.step = step;
  const clear = (r: Rep, samples: {t:number}[]) => {
    const ts = samples.filter((s) => s.t >= r.from - 1e-6 && s.t <= r.to + 1e-6).map((s) => s.t);
    if (ts.some((t, i) => i > 0 && t - ts[i - 1]! > MAX_GAP + 1e-6)) return false;
    const enough = (a: number, b: number) => ts.filter((t) => t >= a - 1e-6 && t <= b + 1e-6).length >= 0.8 * ((b - a) / step + 1);
    return enough(r.from, r.at.t) && enough(r.at.t, r.to);
  };
  const unclear = reps.filter((r) => {
    const ok = clear(r,seen);
    if(audit) audit.windows.push({n:r.n,from:r.from,to:r.to,turn:r.at.t,reason:ok?null:clear(r,raw)?'tracking':'sampling'});
    return !ok;
  }).map((r) => r.n);
  reps.splice(0, reps.length, ...reps.filter((r) => !unclear.includes(r.n)));
  if (!reps.length) return { error: `We could not see your reps clearly. Film in good light, keep the phone still, and keep your whole body in frame.` };
  const halves = (r: Rep): [number, number] => [Math.round((r.at.t - r.from) * 10) / 10, Math.round((r.to - r.at.t) * 10) / 10];
  const findings = [...spec.rules(reps), ...tempo(spec, reps, halves), ...consistency(spec, reps)];
  // Experimental extension checks are restricted to recorded clips with explicit opt-in.
  if (audit?.strictRange) {
    if (m === 'squat' || m === 'lunge' || m === 'push-up')
      findings.push(fullReturn(reps, m === 'push-up' ? 'elbow' : 'knee'));
    if (m === 'deadlift') findings.push(rule(reps, r=>knee(r.body.near)<165,
      'Range: knees extended at the top.', n=>`Range: ${n} did not show full knee extension at the top.`,
      'Keep your knees visible at the finish.'));
  }
  const perRep: RepResult[] = reps.map((r) => {
    const faults = findings.filter((f) => f.reps?.includes(r.n)).map((f) => f.text.split(':')[0]!);
    return { n: r.n, t: r.at.t, from: r.from, to: r.to, angle: Math.round(r.v), phases: halves(r), faults, notes: faults.map((label) => repNote(spec, reps, r, label, halves)) };
  });
  // The rep to copy: a clean one with the furthest range. Only worth naming when there is another rep to compare it with.
  const better = (a: Rep, b: Rep) => (spec.extreme === 'min' ? a.v < b.v : a.v > b.v);
  const clean = reps.filter((r) => !perRep.find((p) => p.n === r.n)!.faults.length);
  if (reps.length > 1 && clean.length) perRep.find((p) => p.n === clean.reduce((a, r) => (better(r, a) ? r : a)).n)!.best = true;
  return { reps: reps.length, joint: spec.joint, phaseNames: spec.phases, good: perRep.filter((r) => !r.faults.length).length, perRep, findings, unclear, frames: { seen: seen.length, total: frames.length }, slowdown: slowdown(spec.phases, reps) };
}

/** One fault in one rep, as the moment it showed and what went wrong there. Tempo and Consistency apply to every movement, so they are built here. */
function repNote(spec: Spec, reps: Rep[], r: Rep, label: string, halves: (r: Rep) => [number, number]): RepNote {
  const main = spec.notes[spec.faults[0]!]!;
  if (label === 'Tempo') return { label, moment: `Way ${spec.phases[0].toLowerCase()}`, text: `took ${halves(r)[0].toFixed(1)} s, too fast`, t: whenT(r, 'first') };
  if (label === 'Consistency') {
    const best = reps.reduce((a, x) => ((spec.extreme === 'min' ? x.v < a.v : x.v > a.v) ? x : a));
    return { label, moment: main[1], text: `${Math.round(Math.abs(best.v - r.v))} degrees short of your best rep, rep ${best.n}`, t: r.at.t };
  }
  if (label === 'Range' && !spec.notes.Range) {
    const pull = spec === specs.deadlift;
    const start = !pull && r.restV < 165;
    const joint = spec === specs['push-up'] ? 'elbow' : 'knee';
    return { label, moment:start?'Start':'Top', text:`full ${joint} extension not verified`, t:start?r.from:pull?r.at.t:r.to };
  }
  const [when, moment, text] = spec.notes[label] ?? ['turn', main[1], label.toLowerCase()];
  return { label, moment, text: typeof text === 'function' ? text(r) : text, t: whenT(r, when) };
}

/** The frames where the camera sees every joint the rules need, on the side being read. */
function bodies(spec: Pick<Spec, 'need'>, frames: Frame[], sideName: 'left' | 'right'): { t: number; body: Body; frame: Frame }[] {
  const out: { t: number; body: Body; frame: Frame }[] = [];
  for (const f of frames) {
    if (!f.pose) continue;
    const near = sideOf(f.pose, sideName);
    if (!spec.need.every((k) => (near[k].visibility ?? 1) >= SURE)) continue;
    out.push({ t: f.t, frame: f, body: { near, far: sideOf(f.pose, sideName === 'left' ? 'right' : 'left'), nose: f.pose[0]! } });
  }
  return out;
}

/** The reps in the seen frames: each leaves the rest zone, reaches the work zone and comes back, with time in each half and enough swing. */
function findReps(spec: Spec, seen: { t: number; body: Body; frame: Frame }[], minPhase: number): Rep[] {
  const reps: Rep[] = [];
  let phase: 'start' | 'rest' | 'work' = 'start';
  let current: Rep | null = null;
  let resting: Body | null = null;
  let restT = 0;
  let restV = 0;
  const moreRested = (a: number, b: number) => (spec.extreme === 'min' ? a > b : a < b);
  for (const s of seen) {
    const v = spec.signal(s.body);
    const last = phase === 'rest' ? reps.at(-1) : undefined;
    if (last && spec.rest(v)) {
      last.afterFrames.push(s.body);
      if (spec.extreme === 'min' ? v > last.after.v : v < last.after.v) last.after = { v, body: s.body };
    }
    if (phase !== 'work') {
      if (spec.rest(v)) {
        if (phase !== 'rest' || moreRested(v, restV)) restV = v;
        phase = 'rest';
        resting = s.body;
        restT = s.t;
      } else if (phase === 'rest' && spec.work(v)) {
        phase = 'work';
        current = { n: reps.length + 1, from: restT, to: 0, at: s.frame, body: s.body, v, restV, start: resting!, frames: [], after: { v, body: s.body }, afterFrames: [] };
      }
    } else if (spec.rest(v)) {
      const rep = { ...current!, to: s.t, after: { v, body: s.body }, afterFrames: [] };
      // A real rep spends time in each half and moves far enough; one-frame flickers across the zones are noise.
      const deg = spec.deg ?? ((x: number) => x);
      if (Math.min(rep.at.t - rep.from, rep.to - rep.at.t) >= minPhase - 1e-6 && Math.abs(deg(rep.restV) - deg(rep.v)) >= MIN_SWING) reps.push({ ...rep, n: reps.length + 1 });
      phase = 'rest';
      resting = s.body;
      restT = s.t;
      restV = v;
      current = null;
    }
    if (current) {
      current.frames.push({ t: s.t, body: s.body });
      if (spec.extreme === 'min' ? v < current.v : v > current.v) Object.assign(current, { at: s.frame, body: s.body, v });
    }
  }
  return reps;
}

/**
 * The live counter, while the camera runs: reps finished so far, or for a hold the seconds held in position. It counts every rep it
 * saw, clear or not; the full check after the set decides which ones it can judge. A rep counts once it is back at rest.
 */
export function liveCount(m: Movement, raw: Frame[], aspect = 1): number {
  const frames = aspect === 1 ? raw : raw.map((f) => ({ ...f, pose: f.pose && f.pose.map((p) => ({ ...p, x: p.x * aspect })) }));
  if (m === 'plank' || m === 'stance-guard') {
    const spec = holds[m];
    return Math.floor(bodies(spec, frames, pickSide(spec, frames)).filter((s) => spec.inPosition(s.body)).length * frameStep(raw));
  }
  const spec = specs[m];
  return findReps(spec, bodies(spec, frames, pickSide(spec, frames)), PUNCHES.includes(m) ? 0.2 : 0.3).length;
}

/** Whether the camera sees, on either side, every joint the movement needs: the live "step back" hint. */
export function inFrame(m: Movement, pose: Point[] | null): boolean {
  if (!pose) return false;
  const { need } = m === 'plank' || m === 'stance-guard' ? holds[m] : specs[m];
  return (['left', 'right'] as const).some((side) => need.every((k) => (sideOf(pose, side)[k].visibility ?? 1) >= SURE));
}

export type JointKey = Key;
/** The joints a movement's rules read on one side, for the live positioning check (live-ready.ts). */
export function jointsOf(m: Movement, pose: Point[], side: 'left' | 'right'): { key: JointKey; point: Point }[] {
  const { need } = m === 'plank' || m === 'stance-guard' ? holds[m] : specs[m];
  const s = sideOf(pose, side);
  return need.map((key) => ({ key, point: s[key] }));
}

/**
 * A live set starts with walking back from the phone and ends with walking up to it. Keep only the frames from the first to the last
 * one with the whole body in view, so the check after the set reads the set. A short gap inside stays, for the rules to judge.
 */
export function trimIdle(m: Movement, frames: Frame[]): Frame[] {
  const first = frames.findIndex((f) => inFrame(m, f.pose));
  if (first < 0) return [];
  let last = frames.length - 1;
  while (!inFrame(m, frames[last]!.pose)) last--;
  return frames.slice(first, last + 1);
}

/** The lifting half of the first and last clear reps, from raw times. Only with 3 or more reps, only for a phase named Up, and only a change of 15% or more. */
function slowdown(phases: [string, string], reps: Rep[]): Slowdown | undefined {
  const up = phases.indexOf('Up');
  if (up < 0 || reps.length < 3) return undefined;
  const lift = (r: Rep) => (up === 0 ? r.at.t - r.from : r.to - r.at.t);
  const [a, b] = [reps[0]!, reps.at(-1)!];
  const first = lift(a);
  const last = lift(b);
  if (first <= 0) return undefined;
  const change = ((last - first) / first) * 100;
  return Math.abs(change) >= 15 ? { firstRep: a.n, lastRep: b.n, first, last, pct: Math.round(change) } : undefined;
}

/** The usual time between frames: the median, so a few dropped frames do not stretch it. */
function frameStep(frames: Frame[]): number {
  const d = frames.slice(1).map((f, i) => f.t - frames[i]!.t).filter((x) => x > 0).sort((a, b) => a - b);
  return d.length ? d[Math.floor(d.length / 2)]! : 0.1;
}

/** Every fault label a movement's report can name, in report order. */
export function faultsOf(m: Movement): string[] {
  if (m === 'plank' || m === 'stance-guard') return holds[m].checks.map((c) => c.okText.split(':')[0]!);
  const spec = specs[m];
  return [...spec.faults, ...(spec.tempo ? ['Tempo'] : []), 'Consistency'];
}

/**
 * Before reading a whole video: in its first 2 seconds, is someone in the picture, with the joints the rules need, filmed from the
 * view the movement needs? A sentence to show when not; null when the setup is fine. Only clear cases stop: under half the frames
 * seeing the body, or 70% of them plainly from the wrong view.
 */
export function setupCheck(m: Movement, raw: Frame[], aspect = 1): string | null {
  const first = raw.filter((f) => f.t <= (raw[0]?.t ?? 0) + 2).map((f) => ({ ...f, pose: f.pose && f.pose.map((p) => ({ ...p, x: p.x * aspect })) }));
  const posed = first.filter((f) => f.pose);
  if (!first.length || posed.length < 0.3 * first.length) return 'We could not see anyone in the first 2 seconds. Start filming with your whole body already in frame.';
  const info = movements.find((x) => x.id === m)!;
  const spec = m === 'plank' || m === 'stance-guard' ? holds[m] : specs[m];
  const sideName = pickSide(spec, posed);
  const sees = posed.filter((f) => spec.need.every((k) => (sideOf(f.pose!, sideName)[k].visibility ?? 1) >= SURE));
  if (sees.length < 0.5 * posed.length) return `We could not see your whole body. Step back to 2 to 3 metres, so your head and feet are both in frame.`;
  if (info.anyView) return null;
  // Shoulder gap over torso length: about 0 side on, over half facing the camera.
  const gap = sees.map((f) => {
    const n = sideOf(f.pose!, 'left');
    const o = sideOf(f.pose!, 'right');
    return Math.abs(n.S.x - o.S.x) / (Math.hypot(n.S.x - n.H.x, n.S.y - n.H.y) || 1e-6);
  });
  const share = (ok: (g: number) => boolean) => gap.filter(ok).length / gap.length;
  if (info.camera === 'side' && share((g) => g > 0.6) >= 0.7) return `Film side on to the camera: from the front, the checker cannot see your ${info.hold ? 'body line' : 'angles'}. Turn 90 degrees and film again.`;
  if (info.camera === 'front' && share((g) => g < 0.2) >= 0.7) return 'Film facing the camera: side on, the checker cannot see this movement. Turn to face the phone and film again.';
  return null;
}

/**
 * How fast to play the video while reading it, from how long one detection takes on this phone. Normal speed when the phone
 * reads 15 or more frames a second; else half speed, which still gives an older phone at least 10 frames per second of video.
 */
export const playbackRate = (detectMs: number): 1 | 0.5 => (detectMs <= 1000 / 15 ? 1 : 0.5);
