import { describe, expect, it } from 'vitest';
import { shrinkPlan } from './shrink-video';

const small = { width: 1280, height: 720, codec: 'avc', bytes: 5_000_000, seconds: 30 };

describe('shrinkPlan', () => {
  it('copies a video that is already small H.264', () => expect(shrinkPlan(small)).toBeNull());
  it('makes the short side 720 and keeps the shape', () => {
    expect(shrinkPlan({ ...small, width: 3840, height: 2160 })).toEqual({ height: 720 });
    expect(shrinkPlan({ ...small, width: 1080, height: 1920 })).toEqual({ width: 720 });
  });
  it('re-encodes an iPhone HEVC video or a heavy one without making it larger', () => {
    expect(shrinkPlan({ ...small, codec: 'hevc' })).toEqual({});
    expect(shrinkPlan({ ...small, bytes: 60_000_000 })).toEqual({});
  });
});
