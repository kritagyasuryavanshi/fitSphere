import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadLink, uploadsOn, watchLink } from './video-storage';

beforeEach(() => {
  vi.stubEnv('VIDEO_BUCKET_URL', 'https://account.example.com/videos/');
  vi.stubEnv('VIDEO_KEY_ID', 'key');
  vi.stubEnv('VIDEO_KEY_SECRET', 'top-secret');
});
afterEach(() => vi.unstubAllEnvs());

describe('video storage', () => {
  it('is off until every key is set', () => {
    expect(uploadsOn()).toBe(true);
    vi.stubEnv('VIDEO_KEY_SECRET', '');
    expect(uploadsOn()).toBe(false);
  });
  it('signs the size and type into an upload link, and never shows the secret', async () => {
    const url = new URL(await uploadLink('abc', 1234));
    expect(url.pathname).toBe('/videos/abc.mp4');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('900');
    expect(url.href).not.toContain('top-secret');
  });
  it('gives different links for different sizes', async () => {
    const sig = async (n: number) => new URL(await uploadLink('abc', n)).searchParams.get('X-Amz-Signature');
    expect(await sig(1)).not.toBe(await sig(2));
  });
  it('signs a watch link for an hour', async () => {
    expect(new URL(await watchLink('abc')).searchParams.get('X-Amz-Expires')).toBe('3600');
  });
});
