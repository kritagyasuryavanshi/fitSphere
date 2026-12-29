import { describe, expect, it } from 'vitest';
import { sessionStory, storyText, weekStory, wrapWords } from './story-card';

describe('story card', () => {
  it('tells the week in days and sports only', () => {
    expect(weekStory({ done: 2, goal: 3, sports: ['Boxing', 'Gym'] })).toEqual({ headline: 'Two days trained', lines: ['Boxing + Gym', 'My goal: 3 days a week'] });
    expect(weekStory({ done: 1, goal: 3, sports: [] }).headline).toBe('One day trained');
  });

  it('celebrates a goal that is met', () => {
    expect(weekStory({ done: 4, goal: 3, sports: ['Gym'] }).headline).toBe('Weekly goal met');
  });

  it('leaves out session numbers that are not there', () => {
    expect(sessionStory({ sport: 'Boxing', minutes: 32, rounds: 6, sets: 0 })).toEqual({ headline: 'Session done', lines: ['Boxing', '32 min', '6 rounds'] });
    expect(sessionStory({ sport: 'Gym', minutes: null, rounds: 0, sets: 1 }).lines).toEqual(['Gym', '1 set']);
    // Under a minute, or a log edited the next day: not a time worth showing.
    expect(sessionStory({ sport: 'Gym', minutes: 0, rounds: 0, sets: 3 }).lines).toEqual(['Gym', '3 sets']);
    expect(sessionStory({ sport: 'Gym', minutes: 900, rounds: 0, sets: 3 }).lines).toEqual(['Gym', '3 sets']);
  });

  it('shows the person every word that goes on the picture', () => {
    expect(storyText({ headline: 'Session done', lines: ['Gym', '3 sets'] })).toBe('Session done · Gym · 3 sets · FitSphere');
  });

  it('breaks long lines at words', () => {
    const measure = (s: string) => s.length;
    expect(wrapWords('Strength & Conditioning + Boxing', 14, measure)).toEqual(['Strength &', 'Conditioning +', 'Boxing']);
    expect(wrapWords('Unbreakable', 4, measure)).toEqual(['Unbreakable']);
  });
});
