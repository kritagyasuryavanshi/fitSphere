import { expect, test } from 'vitest';
import { exercises, filterChoices, filterExercises, muscleGroups } from '../../../lib/exercises';
import { demoIds, movementById, movements, muscleOptions, regions, searchMovements, zones } from './movements';

const list = exercises();
const groups = muscleGroups(list);
const choices = filterChoices(list).muscle;
const options = muscleOptions(groups, choices);
const groupNames = groups.map((g) => g.muscle).sort();
const ids = (query: string) => searchMovements(query).map((m) => m.id);

test('every muscle filter value has a link', () => {
  const linked = new Set(options.flatMap((o) => [o.muscle, ...o.parts]));
  expect(choices.length).toBeGreaterThan(0);
  expect(choices.filter((name) => !linked.has(name))).toEqual([]);
});

test('every link finds exercises', () => {
  const keys = options.flatMap((o) => [o.muscle, ...o.parts]);
  expect(keys.filter((muscle) => filterExercises(list, { muscle }).length === 0)).toEqual([]);
});

test('muscleOptions leaves the catalogue groups unchanged', () => {
  const before = structuredClone(groups);
  muscleOptions(groups, [...choices, 'made up muscle']);
  expect(groups).toEqual(before);
});

test('the 17 groups each have one region and at least one body zone', () => {
  expect(new Set(groupNames).size).toBe(17);
  expect(groupNames).toHaveLength(17);
  expect(regions.flatMap(([, muscles]) => muscles).sort()).toEqual(groupNames);
  const zoned = new Set([...zones.front, ...zones.back].map(([muscle]) => muscle));
  expect([...zoned].sort()).toEqual(groupNames);
});

test('body zones stay inside the art', () => {
  for (const [, left, top, width, height] of [...zones.front, ...zones.back]) {
    expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
    expect(Math.min(width, height)).toBeGreaterThan(0);
    expect(Math.max(left + width, top + height)).toBeLessThanOrEqual(100);
  }
});

test('the six demos each map to exactly one known muscle', () => {
  const six = ['b01', 'c01', 'c06', 'g04', 'q07', 's02'];
  expect(movements.map((m) => m.id).sort()).toEqual(six);
  expect(Object.values(demoIds).flat().sort()).toEqual(six);
  expect(Object.keys(demoIds).filter((muscle) => !groupNames.includes(muscle))).toEqual([]);
  for (const id of six) expect(movementById(id)?.id).toBe(id);
});

test.each(movements)('$name cues are in time order', ({ cues }) => {
  const times = cues.map((c) => c.at);
  expect(times.length).toBeGreaterThan(0);
  expect(times.every((at, i) => at >= 0 && (i === 0 || at > times[i - 1]!))).toBe(true);
});

test.each<[string, string[]]>([
  ['', []],
  ['the workout', []],
  ['zzz', []],
  ['barbell squat', []],
  ['PUSH-UP', ['c06']],
  ['pushups', ['c06']],
  ['push ups', ['c06']],
  ['push-ups', ['c06']],
  ['press ups', ['c06']],
  ['squats', ['q07']],
  ['glute bridge exercise', ['g04']],
  ['bum', ['q07', 'g04']],
  ['back', ['s02']],
  ['chest', ['c06', 'c01']],
  ['dumbbells', ['q07', 's02', 'c01']],
])('search "%s"', (query, expected) => {
  expect(ids(query)).toEqual(expected);
});
