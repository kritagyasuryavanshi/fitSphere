import { describe, expect, it } from 'vitest';
import { photoFor } from './lesson-picture';

describe('photoFor', () => {
  it('gives a slug the same photo every time, from its sport', () => {
    expect(photoFor('boxing', 'jab')).toBe(photoFor('boxing', 'jab'));
    expect(photoFor('boxing', 'jab')).toMatch(/heavybag|gloves|coach-ring/);
  });
  it('falls back to the strength photo for other sports', () => {
    expect(photoFor('sc', 'kettlebell-swing')).toBe('/images/squat-bw.jpg');
  });
});
