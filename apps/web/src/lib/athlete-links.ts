import type { NavItem } from '@/components/layout/nav-links';

// Ask AI is hidden for now (owner, 2026-12-18): the free Gemini quota is too small. Set true to bring back the page, the
// menu link and the lesson questions; the AI provider env vars still decide whether it answers.
export const ASK_AI_VISIBLE = false;

/**
 * The athlete's header and tab links. The phone tab bar holds the five without `desktop`; Today and the account page link
 * the rest (Form check, Exercises, Coaching). Ask AI shows only when it is visible and an AI provider is set.
 */
export function athleteLinks(aiOn: boolean): NavItem[] {
  return [
    { href: '/today', label: 'Today', icon: 'calendar' },
    { href: '/learn', label: 'Explore', icon: 'play' },
    { href: '/train', label: 'Train', icon: 'dumbbell' },
    { href: '/nutrition', label: 'Nutrition', icon: 'bowl' },
    { href: '/progress', label: 'Progress', icon: 'bars' },
    { href: '/exercises', label: 'Exercises', desktop: true },
    { href: '/form-check', label: 'Form check', desktop: true },
    { href: '/coaching', label: 'Coaching', desktop: true },
    ...(aiOn && ASK_AI_VISIBLE ? [{ href: '/ask', label: 'Ask AI', desktop: true } satisfies NavItem] : []),
  ];
}

type Shortcut = [href: string, title: string, hint: string];

/** The other sides of FitSphere a person can open, by the roles they already have. */
export function roleLinks(roles: readonly string[]): Shortcut[] {
  const links: [role: string, link: Shortcut][] = [
    ['admin', ['/admin', 'Owner dashboard', 'Sign-ups, coaches and what waits for you']],
    ['coach', ['/coach', 'Coach tools', 'Your athletes, programs and invite links']],
    ['reviewer', ['/review', 'Review queue', 'Lessons that wait for a second coach']],
    ['athlete', ['/today', 'Your training', 'Today, your plan and your progress']],
  ];
  // Someone who only trains is already on that side.
  if (!roles.some((r) => r !== 'athlete')) return [];
  return links.filter(([role]) => roles.includes(role)).map(([, link]) => link);
}
