import type { MuscleGroup, MusclePart } from '@/lib/exercises';

// The other names on the 3D model, by the muscle whose exercises they show ('' for none). Kept here so a link to one works without the model.
export const SMALL: Record<string, string[]> = {
  abdominals: ['Middle line of the abs'],
  abductors: ['Front of the hip (TFL)'],
  adductors: ['Inner thigh'],
  biceps: ['Biceps'],
  calves: ['Achilles tendon'],
  chest: ['Deep chest'],
  glutes: ['Glutes'],
  hamstrings: ['Hamstrings'],
  lats: ['Lats', 'Teres major'],
  'lower back': ['Lower back', 'Spine muscles'],
  'middle back': ['Rhomboids'],
  quadriceps: ['Quads'],
  triceps: ['Back of the elbow', 'Triceps'],
  '': ['Around the eyes', 'Around the mouth', 'Behind the knee', 'Cheeks', 'Deep calves', 'Deep glutes', 'Foot muscles', 'Forehead', 'Hand muscles', 'IT band', 'Jaw', 'Nose', 'Outer shins', 'Rib muscles', 'Scalp', 'Small neck muscles', 'Small spine muscles', 'Throat', 'Under the chin', 'Under the collarbone', 'Upper arm (inner)'],
};
// Those of them best seen from behind, where no muscle gives a side.
const BEHIND = ['Behind the knee', 'Deep calves', 'Deep glutes', 'Scalp', 'Small neck muscles', 'Small spine muscles'];

/** What the URL picks: a muscle, a part of it with its own exercises, or another name on the model. */
export function choose(query: URLSearchParams, groups: MuscleGroup[], parts: Record<string, MusclePart>) {
  const wanted = query.get('part') ?? '';
  const own = Object.hasOwn(parts, wanted) ? parts[wanted] : undefined;
  const small = own ? undefined : Object.keys(SMALL).find((m) => SMALL[m]!.includes(wanted));
  const label = own || small !== undefined ? wanted : null;
  const group = groups.find((g) => (own ? g.parts.includes(wanted) : g.muscle === (small ?? query.get('muscle')))) ?? null;
  const side = own?.side ?? group?.side ?? (label && BEHIND.includes(label) ? 'back' : 'front');
  const at = query.get('layer');
  // null: not in the URL, so the muscle's own layer is best.
  const layer = at && ['0', '1', '2'].includes(at) ? Number(at) : null;
  return { group, muscle: group?.muscle ?? null, label, own, side, layer } as const;
}
