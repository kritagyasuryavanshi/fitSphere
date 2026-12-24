import { describe, expect, it } from 'vitest';
import { comeback } from './comeback';

const missed = (...ids: string[]) => ids.map((id) => ({ id, playable: true }));

describe('comeback after a missed session', () => {
  it('says nothing when nothing was missed', () => {
    expect(comeback({ missed: [], openToday: false, trainedLately: false })).toBeNull();
  });

  it("puts today's session first, and offers no missed one beside it", () => {
    expect(comeback({ missed: missed('a'), openToday: true, trainedLately: true })).toEqual({ pick: null, ease: false });
  });

  it('offers the newest missed session that can be played on a free day', () => {
    const list = [{ id: 'empty', playable: false }, ...missed('newest', 'older')];
    expect(comeback({ missed: list, openToday: false, trainedLately: true })).toEqual({ pick: list[1], ease: false });
  });

  it('suggests an easier start only after a week with nothing finished and several missed', () => {
    expect(comeback({ missed: missed('a', 'b'), openToday: false, trainedLately: false })!.ease).toBe(true);
    expect(comeback({ missed: missed('a', 'b'), openToday: false, trainedLately: true })!.ease).toBe(false);
    expect(comeback({ missed: missed('a'), openToday: false, trainedLately: false })!.ease).toBe(false);
  });

  it('stays quiet when the only missed session has nothing to play and nothing is on today', () => {
    expect(comeback({ missed: [{ id: 'a', playable: false }], openToday: false, trainedLately: true })).toBeNull();
  });
});
