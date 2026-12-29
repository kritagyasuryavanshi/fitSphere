import { describe, expect, it } from 'vitest';
import { savedAnswers } from './options';

describe('savedAnswers', () => {
  it('keeps texts and lists, and drops anything the database would refuse', () => {
    expect(savedAnswers({ goal: 'muscle', wants: ['technique'], odd: 3, none: null })).toEqual({ goal: 'muscle', wants: ['technique'] });
    expect(savedAnswers(undefined)).toEqual({});
  });
});
