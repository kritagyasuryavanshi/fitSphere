import { describe, expect, it } from 'vitest';
import { clipError, formatClock, loopEmbedUrl, parseClock, toFaults, toPositions } from './lesson-demo';

describe('parseClock', () => {
  it('reads seconds and clock times', () => {
    expect(parseClock('42')).toBe(42);
    expect(parseClock(' 0:42 ')).toBe(42);
    expect(parseClock('1:02:05')).toBe(3725);
    expect(parseClock('')).toBeNull();
  });
  it('refuses anything else', () => {
    expect(parseClock('abc')).toBeNaN();
    expect(parseClock('1:75')).toBeNaN();
    expect(parseClock('-3')).toBeNaN();
  });
});

describe('formatClock', () => {
  it('round-trips', () => {
    expect(formatClock(42)).toBe('0:42');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatClock(null)).toBe('');
  });
});

describe('clipError', () => {
  it('accepts a short window or none', () => {
    expect(clipError(42, 48)).toBeNull();
    expect(clipError(null, null)).toBeNull();
    expect(clipError(null, 6)).toBeNull();
  });
  it('refuses a backwards, long or unreadable window', () => {
    expect(clipError(50, 40)).toMatch(/after the start/);
    expect(clipError(0, 300)).toMatch(/2 minutes/);
    expect(clipError(NaN, 10)).toMatch(/seconds/);
  });
});

describe('toPositions and toFaults', () => {
  it('keeps only well-formed rows', () => {
    expect(toPositions([{ label: ' Start ', cue: 'Feet wide', at: 42.9 }, { label: '', cue: 'x' }, null, { label: 'End' }])).toEqual([
      { label: 'Start', cue: 'Feet wide', at: 42 },
      { label: 'End', cue: '', at: null },
    ]);
    expect(toPositions({})).toEqual([]);
    expect(toFaults([{ wrong: 'Knees cave', right: 'Knees out' }, { wrong: ' ', right: '' }])).toEqual([{ wrong: 'Knees cave', right: 'Knees out' }]);
  });
});

describe('loopEmbedUrl', () => {
  it('mutes, autoplays and cuts the clip', () => {
    const url = new URL(loopEmbedUrl('dQw4w9WgXcQ', 42, 48));
    expect(url.hostname).toBe('www.youtube-nocookie.com');
    expect(url.searchParams.get('mute')).toBe('1');
    expect(url.searchParams.get('start')).toBe('42');
    expect(url.searchParams.get('end')).toBe('48');
    expect(url.searchParams.get('enablejsapi')).toBe('1');
  });
});
