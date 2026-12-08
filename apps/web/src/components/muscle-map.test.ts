import { describe, expect, it } from 'vitest';
import { musclesVars, viewsFor } from './muscle-map';

describe('musclesVars', () => {
  it('colours the art parts of each worked muscle, the main muscle darkest', () => {
    const v = musclesVars('front', [
      { id: 'chest', primary: true },
      { id: 'triceps', primary: false },
      { id: 'front_shoulders', primary: false },
    ]);
    expect(v).toEqual({ '--chest': 'var(--color-ink)', '--triceps': 'var(--color-volt)', '--deltoids': 'var(--color-volt)' });
  });
  it('leaves out parts the view does not show', () => {
    expect(musclesVars('front', [{ id: 'lats', primary: true }])).toEqual({});
    expect(musclesVars('back', [{ id: 'lats', primary: true }])).toEqual({ '--upper-back': 'var(--color-ink)' });
  });
  it('keeps the main colour when a part is both main and secondary', () => {
    const v = musclesVars('front', [
      { id: 'upper_chest', primary: true },
      { id: 'chest', primary: false },
    ]);
    expect(v['--chest']).toBe('var(--color-ink)');
  });
});

describe('viewsFor', () => {
  it('puts the back first only when every muscle is on the back', () => {
    expect(viewsFor([{ id: 'lats' }, { id: 'upper_back' }])).toEqual(['back', 'front']);
    expect(viewsFor([{ id: 'chest' }, { id: 'lats' }])).toEqual(['front', 'back']);
  });
});
