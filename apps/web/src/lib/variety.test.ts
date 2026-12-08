import { describe, expect, it } from 'vitest';
import { onePerMuscle } from './variety';

const item = (slug: string, main?: string) => ({ slug, worked: main ? [{ id: main, primary: true }, { id: 'triceps', primary: false }] : [] });

describe('onePerMuscle', () => {
  it('takes the first item for each main muscle before any repeat', () => {
    const items = [item('bench', 'chest'), item('fly', 'chest'), item('row', 'upper_back'), item('press', 'front_shoulders'), item('squat', 'quads')];
    expect(onePerMuscle(items, 4).map((i) => i.slug)).toEqual(['bench', 'row', 'press', 'squat']);
  });
  it('fills up with repeats, in order, when there are too few muscles', () => {
    const items = [item('bench', 'chest'), item('fly', 'chest'), item('row', 'upper_back')];
    expect(onePerMuscle(items, 3).map((i) => i.slug)).toEqual(['bench', 'row', 'fly']);
  });
  it('counts items without muscles as their own group', () => {
    const items = [item('a'), item('b'), item('bench', 'chest')];
    expect(onePerMuscle(items, 2).map((i) => i.slug)).toEqual(['a', 'b']);
  });
});
