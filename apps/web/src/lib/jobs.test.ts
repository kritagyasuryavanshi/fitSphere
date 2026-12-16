import { describe, expect, it } from 'vitest';
import { sendFailures } from './jobs';

describe('sendFailures', () => {
  it('marks a run failed when any email did not send', () => {
    expect(sendFailures({ sent: 4, failed: 2, skipped: 0 })).toEqual(['2 emails not sent']);
    expect(sendFailures({ sent: 0, failed: 1, skipped: 0 })).toEqual(['1 email not sent']);
  });
  it('is healthy when all sent, or when email is not set up', () => {
    expect(sendFailures({ sent: 3, failed: 0, skipped: 1 })).toEqual([]);
    expect(sendFailures(null)).toEqual([]);
  });
});
