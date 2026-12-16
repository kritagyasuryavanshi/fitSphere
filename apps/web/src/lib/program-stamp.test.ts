import { describe, expect, it } from 'vitest';
import { draftStamp } from './program-stamp';

const base = { draftId: 'd1', title: 'Ring Basics', summary: 'Six weeks', weeks: 6, sessionIds: ['b', 'a'] };

describe('draftStamp', () => {
  it('ignores the session order', () => {
    expect(draftStamp(base)).toBe(draftStamp({ ...base, sessionIds: ['a', 'b'] }));
  });
  it('changes with any saved field', () => {
    for (const change of [{ title: 'New' }, { summary: 'x' }, { weeks: 8 }, { sessionIds: ['a', 'c'] }, { draftId: 'd2' }])
      expect(draftStamp({ ...base, ...change })).not.toBe(draftStamp(base));
  });
});
