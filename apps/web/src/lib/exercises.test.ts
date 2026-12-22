import { describe, expect, it } from 'vitest';
import { exercises, filterChoices, filterExercises, findExercise, lessonFor, lessonSlugs, muscleGroups, toExercise, mainTargets, muscleLabel, muscleParts, slugOf } from './exercises';
import { GROUP_PARTS, PARTS } from './exercise-parts';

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
      expect(g.top.length).toBeGreaterThan(0);
      expect(g.top.length).toBeLessThanOrEqual(6);
      // Strength work only: no stretch or foam roller, unless picked by hand (Superman is filed as a stretch).
      for (const t of g.top) if (findExercise(t.slug)!.category !== 'strength') expect(Object.values(PARTS).flat().map(slugOf), t.slug).toContain(t.slug);
    }
  });

  it('starts with the exercises that aim at the muscle and counts what the list page shows', () => {
    const quads = groups.find((g) => g.muscle === 'quadriceps')!;
    expect(quads.top.slice(0, 3).map((t) => t.name)).toEqual(['Leg Extensions', 'Leg Press', 'Goblet Squat']);
    const chest = groups.find((g) => g.muscle === 'chest')!;
    expect(chest.allCount).toBe(filterExercises(all, { muscle: 'chest' }).length);
    expect(chest.mainCount).toBeLessThan(chest.allCount);
    // One from each part of the chest, not three of the same.
    expect(chest.top.slice(0, 3).map((t) => findExercise(t.slug)!.targets[0])).toEqual(['Upper chest', 'Mid chest', 'Lower chest']);
  });

  it('names the other muscles each exercise works, and lists helpers apart', () => {
    const chest = groups.find((g) => g.muscle === 'chest')!;
    expect(chest.top.find((t) => t.slug === 'barbell-bench-press-medium-grip')!.also).toEqual(['Shoulders', 'Triceps']);
    expect(chest.helpers.length).toBeGreaterThan(0);
    for (const h of chest.helpers) expect(findExercise(h.slug)!.primaryNames).not.toContain('chest');
  });
});

describe('muscle parts', () => {
  const all = exercises();
  const parts = muscleParts(all);

  it('only tags exercises that exist, once per part', () => {
    for (const [name, ids] of Object.entries(PARTS)) {
      for (const id of ids) expect(findExercise(slugOf(id)), `${name}: ${id}`).toBeDefined();
      expect(new Set(ids).size, name).toBe(ids.length);
    }
  });

  it('gives the upper chest incline work first', () => {
    const names = parts['Upper chest']!.top.map((t) => t.name);
    expect(names[0]).toMatch(/Incline Bench Press/);
    expect(names.slice(0, 3).every((n) => /incline/i.test(n))).toBe(true);
  });

  it('keeps every pick in the list and the filter of its whole muscle', () => {
    for (const [muscle, names] of Object.entries(GROUP_PARTS)) {
      const list = filterExercises(all, { muscle }).map((e) => e.slug);
      for (const name of names) for (const id of PARTS[name]!) expect(list, `${muscle}: ${id}`).toContain(slugOf(id));
    }
  });

  it('shows no expert exercise and no stretch among the first picks', () => {
    for (const [name, ids] of Object.entries(PARTS))
      for (const id of ids.slice(0, 6)) {
        const e = findExercise(slugOf(id))!;
        expect(e.level, `${name}: ${id}`).not.toBe('expert');
        expect(/SMR|Stretch/i.test(id), `${name}: ${id}`).toBe(false);
      }
  });

  it('says the same main muscle on the tile and the page, and never loses the database one', () => {
    const rows = findExercise('seated-cable-rows')!;
    expect(mainTargets(rows)).toEqual(['Middle back', 'Mid traps']);
    expect(mainTargets(findExercise('incline-dumbbell-press')!)).toEqual(['Upper chest']);
    expect(mainTargets(findExercise('straight-raises-on-incline-bench')!)).toEqual(['Shoulders', 'Lower traps']);
    // The database files these three under the wrong muscle.
    expect(mainTargets(findExercise('cable-hip-adduction')!)).toEqual(['Inner thigh']);
    expect(mainTargets(findExercise('hip-flexion-with-band')!)).toEqual(['Hip flexors']);
    expect(mainTargets(findExercise('smith-machine-reverse-calf-raises')!)).toEqual(['Shins']);
  });

  it('filters the list by a part, best first', () => {
    const list = filterExercises(all, { muscle: 'Rear delt' });
    expect(list).toHaveLength(PARTS['Rear delt']!.length);
    expect(list[0]!.slug).toBe(slugOf(PARTS['Rear delt']![0]!));
  });

  it('puts main exercises before helpers when the list is filtered by a muscle', () => {
    const main = filterExercises(all, { muscle: 'quadriceps' }).map((e) => e.primaryNames.includes('quadriceps') || PARTS.Quads!.map(slugOf).includes(e.slug));
    expect(main.lastIndexOf(true)).toBeLessThan(main.indexOf(false));
  });

  it('offers each part once in the muscle filter', () => {
    const shown = filterChoices(all).muscle.map((m) => muscleLabel(m).toLowerCase());
    expect(shown).toContain('upper chest');
    expect(new Set(shown).size).toBe(shown.length);
  });
});
