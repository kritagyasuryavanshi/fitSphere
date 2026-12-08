import { describe, expect, it } from 'vitest';
import { onePerGroup } from './variety';

const item = (slug: string, discipline: string) => ({ slug, discipline });

describe('onePerGroup', () => {
  it('takes the first item of each body part before any repeat', () => {
    const items = [item('bench', 'chest'), item('incline', 'chest'), item('row', 'back'), item('pulldown', 'back'), item('squat', 'legs'), item('press', 'shoulders')];
    expect(onePerGroup(items, 4).map((i) => i.slug)).toEqual(['bench', 'row', 'squat', 'press']);
  });
  it('fills up with repeats, in order, when there are too few groups', () => {
    const items = [item('bench', 'chest'), item('incline', 'chest'), item('row', 'back')];
    expect(onePerGroup(items, 3).map((i) => i.slug)).toEqual(['bench', 'row', 'incline']);
  });
});
