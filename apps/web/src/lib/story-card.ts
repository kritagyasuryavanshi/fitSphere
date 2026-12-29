// The words on a story card. Only what these types hold can reach the picture: no name, email, coach, program or session
// title, date, body weight, load, injury or note. Coach-written titles stay out because they can hold a person's name.
export type Story = { headline: string; lines: string[] };

const small = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function weekStory({ done, goal, sports }: { done: number; goal: number; sports: string[] }): Story {
  return {
    headline: done >= goal ? 'Weekly goal met' : `${small[done] ?? done} ${done === 1 ? 'day' : 'days'} trained`,
    lines: [...(sports.length ? [sports.join(' + ')] : []), `My goal: ${count(goal, 'day')} a week`],
  };
}

/** A log finished later than this after it was opened was left open, so its time says nothing. */
const MAX_MINUTES = 300;

export function sessionStory({ sport, minutes, rounds, sets }: { sport: string; minutes: number | null; rounds: number; sets: number }): Story {
  return {
    headline: 'Session done',
    lines: [sport, ...(minutes && minutes <= MAX_MINUTES ? [`${minutes} min`] : []), ...(rounds ? [count(rounds, 'round')] : []), ...(sets ? [count(sets, 'set')] : [])],
  };
}

/** Everything on the picture, shown before the person saves it. */
export const storyText = (s: Story) => [s.headline, ...s.lines, 'FitSphere'].join(' · ');

export function wrapWords(text: string, width: number, measure: (s: string) => number): string[] {
  const rows: string[] = [];
  for (const word of text.split(' ')) {
    const last = rows.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= width) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
  }
  return rows;
}
