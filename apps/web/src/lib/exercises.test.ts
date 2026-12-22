import { describe, expect, it } from 'vitest';
import { exercises, filterExercises, findExercise, lessonFor, lessonSlugs, muscleGroups, toExercise } from './exercises';

const raw = {
  id: 'Barbell_Squat',
  name: 'Barbell Squat',
  level: 'beginner',
  equipment: 'barbell',
  category: 'strength',
  primaryMuscles: ['quadriceps'],
  secondaryMuscles: ['glutes', 'middle back', 'adductors'],
  instructions: ['Stand tall.', 'Sit down.'],
  images: ['Barbell_Squat/0.jpg', 'Barbell_Squat/1.jpg'],
};

describe('toExercise', () => {
  it('makes a URL slug, pinned image URLs and map muscles', () => {
    const e = toExercise(raw);
    expect(e.slug).toBe('barbell-squat');
    expect(e.images[0]).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/gh\/yuhonas\/free-exercise-db@[0-9a-f]{40}\/exercises\/Barbell_Squat\/0\.jpg$/);
    // Main muscle first; a muscle the map lacks (adductors) stays in the names but gets no map id.
    expect(e.muscles).toEqual([
      { id: 'quads', name: 'Quads', primary: true },
      { id: 'glutes', name: 'Glutes', primary: false },
      { id: 'upper_back', name: 'Upper back', primary: false },
    ]);
    expect(e.muscleNames).toEqual(['quadriceps', 'glutes', 'middle back', 'adductors']);
    expect(e.unmapped).toEqual(['adductors']);
  });

  it('keeps one map entry per muscle id, main winning', () => {
    const e = toExercise({ ...raw, primaryMuscles: ['traps'], secondaryMuscles: ['middle back'] });
    expect(e.muscles).toEqual([{ id: 'upper_back', name: 'Upper back', primary: true }]);
  });

  it('reads a missing equipment as body only', () => {
    expect(toExercise({ ...raw, equipment: null }).equipment).toBe('body only');
  });
});

describe('the dataset', () => {
  it('has every exercise once, with steps', () => {
    const all = exercises();
    expect(all.length).toBeGreaterThan(850);
    expect(new Set(all.map((e) => e.slug)).size).toBe(all.length);
    expect(all.every((e) => e.steps.length > 0 && /^[a-z0-9-]+$/.test(e.slug))).toBe(true);
  });

  it('finds by slug', () => {
    expect(findExercise('barbell-squat')?.name).toBe('Barbell Squat');
    expect(findExercise('nope')).toBeUndefined();
  });
});

describe('filterExercises', () => {
  const list = [
    toExercise(raw),
    toExercise({ ...raw, id: 'Pushups', name: 'Pushups', equipment: 'body only', level: 'beginner', primaryMuscles: ['chest'], secondaryMuscles: [] }),
    toExercise({ ...raw, id: 'Front_Squat', name: 'Front Squat (Clean Grip)', level: 'expert' }),
  ];
  const names = (f: Parameters<typeof filterExercises>[1]) => filterExercises(list, f).map((e) => e.name);

  it('matches every word of the search, any case', () => {
    expect(names({ q: 'SQUAT front' })).toEqual(['Front Squat (Clean Grip)']);
    expect(names({ q: '  ' })).toHaveLength(3);
  });

  it('filters by muscle (main or other), equipment and level together', () => {
    expect(names({ muscle: 'glutes' })).toEqual(['Barbell Squat', 'Front Squat (Clean Grip)']);
    expect(names({ equipment: 'body only' })).toEqual(['Pushups']);
    expect(names({ muscle: 'quadriceps', level: 'expert' })).toEqual(['Front Squat (Clean Grip)']);
  });
});

describe('lessonFor', () => {
  it('links a reference exercise to its full Learn lesson', () => {
    expect(lessonFor('barbell-squat')).toBe('/learn/gym/back-squat');
    expect(lessonFor('dead-bug')).toBe('/learn/sc/dead-bug');
    expect(lessonFor('cable-hammer-curls-rope-attachment')).toBeUndefined();
  });
  it('only names reference exercises that exist', () => {
    for (const slug of lessonSlugs()) expect(findExercise(slug), slug).toBeDefined();
  });
});

describe('muscleGroups', () => {
  const all = exercises();
  const groups = muscleGroups(all);

  it('covers every muscle in the data and shows only exercises that mainly work it', () => {
    expect(groups.map((g) => g.muscle).sort()).toEqual([...new Set(all.flatMap((e) => e.muscleNames))].sort());
    for (const g of groups) {
      expect(g.top).toHaveLength(6);
      for (const t of g.top) expect(findExercise(t.slug)?.primaryNames).toContain(g.muscle);
    }
  });

  it('puts exercises with a full lesson first and counts what the list page shows', () => {
    const chest = groups.find((g) => g.muscle === 'chest')!;
    expect(lessonFor(chest.top[0]!.slug)).toBeTruthy();
    expect(chest.allCount).toBe(filterExercises(all, { muscle: 'chest' }).length);
    expect(chest.mainCount).toBeLessThan(chest.allCount);
  });
});
