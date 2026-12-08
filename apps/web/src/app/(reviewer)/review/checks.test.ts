import { describe, expect, it } from 'vitest';
import { checksFor } from './checks';

describe('checksFor', () => {
  it('asks all 5 checks for a lesson with a video', () => {
    expect(checksFor(true)).toEqual(['Technique is correct', 'Steps match the video', 'Safety guidance is enough', 'No medical or injury claims', 'Video is public and plays']);
  });

  it('drops the 2 video checks for a lesson with no video, such as a movement card', () => {
    expect(checksFor(false)).toEqual(['Technique is correct', 'Safety guidance is enough', 'No medical or injury claims']);
  });
});
