import { describe, expect, it } from 'vitest';
import { photoFor } from './lesson-picture';

describe('photoFor', () => {
  it('gives a slug the same photo every time, from its sport', () => {
    expect(photoFor('boxing', 'jab')).toBe(photoFor('boxing', 'jab'));
    expect(photoFor('boxing', 'jab')!.src).toMatch(/heavybag|coach-pads|coach-ring/);
  });
  it('has no photo for a sport without its own, so the tile names the focus instead', () => {
    expect(photoFor('sc', 'kettlebell-swing')).toBeUndefined();
  });
  it('gives the two boxing lessons on the home page different photos', () => {
    expect(photoFor('boxing', 'stance')!.src).not.toBe(photoFor('boxing', 'guard')!.src);
  });
});
