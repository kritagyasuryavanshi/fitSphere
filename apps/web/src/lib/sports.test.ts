import { describe, expect, it } from 'vitest';
import { activeSports, firstSport, openingView, progressView } from './sports';

const live = [{ id: 'boxing' }, { id: 'sc' }, { id: 'gym' }];

describe('firstSport', () => {
  it('picks the first chosen sport in library order', () => {
    expect(firstSport(['gym', 'sc'], live)).toBe('sc');
    expect(firstSport(['gym'], live)).toBe('gym');
  });
  it('never assumes boxing when nothing live is chosen', () => {
    expect(firstSport([], live)).toBeNull();
    expect(firstSport(['cricket'], live)).toBeNull();
  });
});

describe('activeSports', () => {
  it('joins program sports and chosen sports, once each, in a fixed order', () => {
    expect(activeSports(['gym', 'gym'], ['sc', 'gym'])).toEqual(['sc', 'gym']);
    expect(activeSports([], ['cricket'])).toEqual([]);
  });
});

describe('openingView', () => {
  const view = (over: Partial<Parameters<typeof openingView>[0]>) => openingView({ lastTrained: null, programs: [], chosen: [], ...over });
  it('opens a mixed athlete on the sport they trained last', () => {
    expect(view({ lastTrained: 'gym', programs: ['boxing', 'gym'] })).toBe('gym');
    expect(view({ lastTrained: 'sc', programs: ['boxing', 'gym'] })).toBe('training');
    expect(view({ lastTrained: 'gym', programs: ['boxing'], chosen: ['boxing', 'gym'] })).toBe('gym');
  });
  it('ignores a last session from a sport they no longer train', () => {
    expect(view({ lastTrained: 'gym', programs: ['boxing'], chosen: ['boxing'] })).toBe('training');
  });
  it('uses programs, then the sign-up choice, when nothing is logged', () => {
    expect(view({ programs: ['gym'], chosen: ['boxing'] })).toBe('gym');
    expect(view({ programs: ['gym', 'boxing'] })).toBe('training');
    expect(view({ chosen: ['gym'] })).toBe('gym');
    expect(view({})).toBe('training');
  });
});

describe('progressView', () => {
  it('opens on gym for an athlete who trains only in the gym', () => {
    expect(progressView(['gym'])).toBe('gym');
  });
  it('opens on the training view when boxing or S&C is chosen, or nothing is', () => {
    expect(progressView(['gym', 'sc'])).toBe('training');
    expect(progressView(['boxing'])).toBe('training');
    expect(progressView([])).toBe('training');
  });
});
