import type { MuscleGroup, MusclePart } from '@/lib/exercises';
import type { BodyMuscle } from './body-view';

// Small parts of the model seen from behind that have no exercises, so no side of their own.
const BEHIND = ['Behind the knee', 'Deep calves', 'Deep glutes', 'Scalp', 'Small neck muscles', 'Small spine muscles'];

/** What the URL picks: a muscle, a part of it, or a small part that only the 3D model knows (`model` is empty until it loads). */
export function choose(query: URLSearchParams, groups: MuscleGroup[], parts: Record<string, MusclePart>, model: BodyMuscle[]) {
  const wanted = query.get('part');
  const own = wanted && Object.hasOwn(parts, wanted) ? parts[wanted] : undefined;
  const small = own ? undefined : model.find((m) => m.label === wanted);
  const label = own || small ? wanted : null;
  const group = groups.find((g) => (own ? g.parts.includes(wanted!) : g.muscle === (small ? small.group : query.get('muscle')))) ?? null;
  const side = own?.side ?? group?.side ?? (label && BEHIND.includes(label) ? 'back' : 'front');
  const at = query.get('layer');
  // null: not in the URL, so the muscle's own layer is best.
  const layer = at && ['0', '1', '2'].includes(at) ? Number(at) : null;
  return { group, muscle: group?.muscle ?? null, label, own, side, layer } as const;
}
