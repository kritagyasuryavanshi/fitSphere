// The answer values for sign-up steps 2 and 3. Server actions accept only these.

export type Option = { value: string; label: string; hint?: string };

// Change a version whenever its consent text changes, so an old yes does not cover new wording.
export const AI_NOTES_NOTICE = 'ai-notes-2026-11-12';
export const AI_METRICS_NOTICE = 'ai-metrics-2026-11-12';

/** The AI consent switches on the account page. The server owns which notice version is current. */
export const aiSwitches = [
  {
    purpose: 'ai_health_personalisation',
    label: 'Use my injury notes in AI answers',
    hint: 'Turn on only if you want answers that respect your limits. Sent to our AI provider outside India, without your name or contact details.',
  },
  {
    purpose: 'ai_body_metrics',
    label: 'Use my weight and height in AI answers',
    hint: 'Sent to our AI provider outside India, without your name or contact details.',
  },
] as const;

export const yesNo: Option[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

/** A saved consent as the yes/no form value; empty when the user has never answered. */
export function consentValue(granted: boolean | null | undefined): string {
  return granted == null ? '' : granted ? 'yes' : 'no';
}

export const boxingExperience: Option[] = [
  { value: 'new', label: 'Brand new', hint: 'Never thrown a punch' },
  { value: 'few_classes', label: 'A few classes', hint: 'Know stance and the jab' },
  { value: 'one_year', label: 'Trained 1+ year', hint: 'Comfortable with combos' },
  { value: 'competes', label: 'I spar or compete', hint: 'Looking to sharpen' },
];

export const boxingWants: Option[] = [
  { value: 'technique', label: 'Learn proper technique' },
  { value: 'fitness', label: 'Get fitter' },
  { value: 'strength', label: 'Build strength' },
  { value: 'sparring', label: 'Prepare to spar' },
  { value: 'weight_loss', label: 'Lose weight' },
];

export const trainingDays: Option[] = ['2', '3', '4', '5', '6'].map((d) => ({ value: d, label: d }));

/** Optional. "any" is a real choice, because a radio cannot be cleared; it is saved as no answer. */
export const trainingMinutes: Option[] = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '60 min or more' },
  { value: 'any', label: 'Not sure' },
];

/** The sports that share the goal, place and lifting questions of step 3. */
export const strengthSports = ['gym', 'sc'];

/** One sport's saved answers, ready to save again: saving a sport replaces all its answers, so each step keeps the others'. */
export function savedAnswers(answers: Record<string, unknown> | undefined): Record<string, string | string[]> {
  return Object.fromEntries(
    Object.entries(answers ?? {}).flatMap(([k, v]): [string, string | string[]][] => (typeof v === 'string' ? [[k, v]] : Array.isArray(v) ? [[k, v.map(String)]] : [])),
  );
}

export const equipment: Option[] = [
  { value: 'gloves', label: 'Gloves and wraps' },
  { value: 'heavy_bag', label: 'Heavy bag' },
  { value: 'rope', label: 'Skipping rope' },
  { value: 'weights', label: 'Dumbbells or kettlebell' },
  { value: 'gym', label: 'Gym access' },
];

export const gymGoals: Option[] = [
  { value: 'muscle', label: 'Build muscle', hint: 'Get bigger and more defined' },
  { value: 'fat_loss', label: 'Lose fat', hint: 'Drop weight, keep muscle' },
  { value: 'strength', label: 'Get stronger', hint: 'Lift heavier' },
  { value: 'fitness', label: 'Get fitter', hint: 'More energy and stamina' },
];

export const gymPlaces: Option[] = [
  { value: 'full_gym', label: 'Full gym' },
  { value: 'home', label: 'Home, with dumbbells' },
  { value: 'bodyweight', label: 'Bodyweight only' },
];

export const liftingExperience: Option[] = [
  { value: 'new', label: 'New to it' },
  { value: 'under_1', label: 'Under 1 year' },
  { value: '1_to_3', label: '1 to 3 years' },
  { value: '3_plus', label: '3+ years' },
];

/** The label for a stored value, or the value itself if the list has changed since. */
export function labelOf(options: Option[], value: unknown): string {
  return options.find((o) => o.value === value)?.label ?? String(value ?? '');
}

/** Keeps only known values, so a forged form field never reaches the database. */
export function pick(options: Option[], values: string[]): string[] {
  return values.filter((v, i) => values.indexOf(v) === i && options.some((o) => o.value === v));
}
