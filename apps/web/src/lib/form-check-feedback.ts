// How a form check report is presented: setup cues, what the evidence supports, one priority, and a comparison between tries.
// It only reads a finished report. The rules, thresholds and scores stay in form-check.ts.
import { faultsOf, type Finding, type Movement, type MovementInfo, type Report, type RepResult } from './form-check';

type Scored = Exclude<Report, { error: string }>;

/** What the rules need from the picture for each movement: where a rep starts and ends, and the joints that must show. */
export const setupCues: Record<Movement, string[]> = {
  squat: ['Stand tall before the first rep and after the last one.', 'Keep your shoulder, hip, knee and ankle visible at the bottom. Plates can hide them.', 'A side view shows depth best. The knee check needs a view closer to the front.'],
  deadlift: ['Start in your set position at the bar, and finish each rep back at the floor.', 'Keep your hip, knee and ankle clear of the plates in the picture.'],
  'push-up': ['Start and finish each rep with your arms straight.', 'Put the phone low, near the height of your body, so your shoulder, elbow, hand, hip and ankle all show.'],
  'overhead-press': ['Start each rep with the weight at your shoulders and your elbows bent.', 'Leave space above your head, so your hands stay in frame at the top.'],
  lunge: ['Stand tall between reps.', 'Leave space in front for the step, so both feet stay in frame.', 'Walking lunges can leave the picture. Step back to the same spot instead.'],
  jab: ['Start in your guard with the elbow bent, and return to it after every jab.', 'Leave space in front for the full reach.', 'The rear hand is judged only in reps where the camera sees it.'],
  cross: ['Start in your guard with the elbow bent, and return to it after every cross.', 'Leave space in front for the full reach, and keep your hips in frame.', 'The lead hand is judged only in reps where the camera sees it.'],
  'lead-hook': ['Start in your guard with the elbows down, and return to it after every hook.', 'Keep both shoulders, elbows and fists in frame.'],
  'romanian-deadlift': ['Stand tall before the first rep and after every rep.', 'Keep your shoulder, hip, knee and ankle visible as you hinge.'],
  'glute-bridge': ['Start each rep with your hips down.', 'Put the phone low, so your shoulder, hip and knee all show.'],
  'kettlebell-swing': ['Start standing tall, and film a few swings in a row.', 'Leave space above your head and in front for the bell.'],
  'dumbbell-row': ['Start each rep with the arm hanging straight.', 'Row with the arm nearest the camera, so your body does not hide it.'],
  'bicep-curl': ['Start and finish each rep with the arm straight.', 'Curl with the arm nearest the camera, so your body does not hide it.'],
  plank: ['Put the phone low, near the height of your body.', 'Keep your shoulder, hip and ankle in frame for the whole hold.'],
  'stance-guard': ['Keep your head, both fists and both feet in frame.', 'Get into your guard, then hold it still.'],
};

/**
 * How well the camera saw the set. It is not an accuracy score: no cut-off here comes from calibration clips. They only decide how
 * much the page says.
 */
export type Coverage = 'clear' | 'partial' | 'limited';
export function coverage(r: Scored): Coverage {
  const share = r.frames.total ? r.frames.seen / r.frames.total : 0;
  if (share < 0.75 || r.unclear.length >= r.reps) return 'limited';
  return share >= 0.9 && !r.unclear.length && r.reps >= (r.hold ? 10 : 2) ? 'clear' : 'partial';
}

/** Enough of the set was seen to rank reps, pick a correction or compare tries. A short clip can pass; one with gaps or unclear reps cannot. */
export const adequate = (r: Scored) => r.frames.total > 0 && r.frames.seen / r.frames.total >= 0.9 && !r.unclear.length;

/** Whether the page may advise: only a calibrated movement on an adequate view. Otherwise it shows neutral data. */
export const canAdvise = (info: MovementInfo, r: Scored) => info.calibrated && adequate(r);

/** How well the camera saw the set, as a title and a sentence. It never suggests acting on a result that cannot advise. */
export function viewOf(info: MovementInfo, r: Scored): { title: string; text: string } {
  const c = coverage(r);
  const title = { clear: 'Clear view', partial: 'Partly clear view', limited: 'Limited view' }[c];
  if (!adequate(r)) return { title, text: `${c === 'limited' ? 'Too much' : 'Part'} of the set was hard to see, so no correction is picked. Film again before you change anything.` };
  if (c === 'clear') return { title, text: 'The camera saw your set well.' };
  return { title, text: `The camera saw this clip well, but it was short.${info.calibrated ? ' Use the result as a guide.' : ''}` };
}

export const labelOf = (f: Finding) => f.text.split(':')[0]!;

/** What each check returned, with no verdict or tip, for results that cannot advise. */
export function rawChecks(r: Scored): { label: string; text: string; t?: number }[] {
  return r.findings.map((f) => ({
    label: labelOf(f),
    text: f.ok ? 'not flagged' : f.reps?.length ? `flagged in ${f.reps.length === 1 ? 'rep' : 'reps'} ${f.reps.join(', ')}` : 'flagged',
    ...(!f.ok && f.t !== undefined ? { t: f.t } : {}),
  }));
}

/** Why a check failed to run, and what to do next. The check never got as far as judging, so it never blames the person's form or filming. */
export function failureText(error: unknown, stage: string, hidden: boolean): string {
  if (hidden) return 'The check did not finish while this page was in the background. Keep the page in front, then try again.';
  const message = error instanceof Error ? error.message : '';
  if (message === 'Worker stopped') return 'The checker stopped responding on this device. This is not a problem with your form or filming. Close other tabs and apps, then try again. If it happens again, use a shorter clip or another device.';
  if (message === 'Pose worker unavailable') return 'The checker could not start on this device. This is not a problem with your form or filming. Check your connection, reload the page, then try again.';
  if (['Video metadata unavailable', 'First frame unavailable', 'Video seeking failed', 'Playback stalled', 'Video skipped frames'].includes(message)) return 'This browser could not read the video all the way through. Try again, or use a shorter clip or another browser.';
  return `The checker stopped during ${stage}. Reload the page, then try again. If it happens again, use another browser or device.`;
}

const WHY_NOT: Record<string, string> = {
  Consistency: 'needs 2 or more clear reps',
  Knees: 'needs a view closer to the front',
  'Rear hand': 'not clearly visible to the camera',
  'Lead hand': 'not clearly visible to the camera',
};

/** What this result cannot tell, in plain sentences. A check that did not run is named, never passed in silence. */
export function limitsOf(info: MovementInfo, r: Scored): string[] {
  const judged = r.findings.map(labelOf);
  const missed = faultsOf(info.id).filter((l) => !judged.includes(l));
  return [
    ...(info.calibrated ? [] : ['Diagnostic only: this movement has not been calibrated on real clips yet.']),
    ...missed.map((l) => `Not checked: ${l} (${WHY_NOT[l] ?? 'no result in this clip'}).`),
    'Angles are estimates from one camera, and they shift with the filming angle.',
  ];
}

/** The one fault to work on: the rules list them by importance. None when the result cannot advise. */
export function priority(info: MovementInfo, r: Scored): Finding | undefined {
  return canAdvise(info, r) ? r.findings.find((f) => !f.ok) : undefined;
}

/** One place in the set. No `rep` means the camera did not see it well enough to judge. */
export type TimelineItem = { n: number; rep?: RepResult; mark?: 'strongest' | 'attention' };

/**
 * Every rep in the order it happened. strongest: the clean rep with the furthest range, only when it beats the other clean reps by at
 * least a whole degree. attention: a rep with the priority fault, the one with the most faults. A result that cannot advise
 * marks neither, but keeps every rep.
 */
export function timeline(info: MovementInfo, r: Scored): TimelineItem[] {
  const top = priority(info, r);
  const best = r.perRep.find((x) => x.best);
  const tied = r.perRep.some((x) => x !== best && !x.faults.length && x.angle === best?.angle);
  const strongest = canAdvise(info, r) && r.perRep.length > 1 && !tied ? best : undefined;
  const attention = r.perRep.filter((x) => top?.reps?.includes(x.n)).reduce<RepResult | undefined>((w, x) => (!w || x.faults.length > w.faults.length ? x : w), undefined);
  const judged = r.perRep.map((rep): TimelineItem => {
    const mark = rep === strongest ? 'strongest' : rep === attention ? 'attention' : undefined;
    return { n: rep.n, rep, ...(mark ? { mark } : {}) };
  });
  return [...judged, ...r.unclear.map((n) => ({ n }))].sort((a, b) => a.n - b.n);
}

/** All that is kept of an earlier try: counts and fault names, in the page's memory only. No video, frames, body points or times. */
export type Attempt = { movement: Movement; hold: boolean; total: number; clean: number; calibrated: boolean; adequate: boolean; judged: string[]; flagged: Record<string, number>; focus: string | null };

export function attemptOf(info: MovementInfo, r: Scored): Attempt {
  const top = priority(info, r);
  return {
    movement: info.id,
    hold: !!r.hold,
    total: r.reps,
    clean: r.good,
    calibrated: info.calibrated,
    adequate: adequate(r),
    judged: r.findings.map(labelOf),
    flagged: Object.fromEntries(r.findings.filter((f) => !f.ok).map((f) => [labelOf(f), f.reps?.length ?? 0])),
    focus: top ? labelOf(top) : null,
  };
}

const inReps = (n: number) => `in ${n} ${n === 1 ? 'rep' : 'reps'}`;

/** Two tries at the same movement, as counts side by side. why: they cannot be compared fairly. null: nothing to compare. */
export function compareAttempts(before: Attempt | undefined, now: Attempt): { lines: string[] } | { why: string } | null {
  if (!before || before.movement !== now.movement || !before.calibrated || !now.calibrated) return null;
  if (!before.adequate || !now.adequate) return { why: 'One of your two tries was not seen clearly enough to compare.' };
  if (Math.min(before.total, now.total) < (now.hold ? 10 : 2)) return { why: now.hold ? 'Hold for at least 10 seconds both times to compare.' : 'Film at least 2 clear reps both times to compare.' };
  const lines: string[] = [];
  // "Clean" means no fault in the checks that ran, so the counts only compare when the same checks ran.
  const same = before.judged.length === now.judged.length && before.judged.every((l) => now.judged.includes(l));
  if (same) lines.push(`${now.hold ? 'Seconds in good position' : 'Clean reps'}: ${before.clean} of ${before.total} last time, ${now.clean} of ${now.total} this time.`);
  else lines.push('The two clips allowed different checks, so the totals are not compared.');
  const { focus } = before;
  if (focus && !now.judged.includes(focus)) lines.push(`${focus} could not be checked this time.`);
  else if (focus) {
    const count = now.flagged[focus];
    const after = count === undefined ? 'not flagged this time' : now.hold ? 'flagged again this time' : `flagged ${inReps(count)} this time`;
    lines.push(`${focus}: flagged ${now.hold ? '' : `${inReps(before.flagged[focus]!)} `}last time, ${after}.`);
  }
  const fresh = Object.keys(now.flagged).filter((l) => before.judged.includes(l) && !(l in before.flagged));
  if (fresh.length) lines.push(`New this time: ${fresh.join(', ')}.`);
  return { lines };
}
