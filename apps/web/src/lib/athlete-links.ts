import type { NavItem } from '@/components/layout/nav-links';

// Ask AI is hidden for now (owner, 2026-12-18): the free Gemini quota is too small. Set true to bring back the page, the
// menu link and the lesson questions; the AI provider env vars still decide whether it answers.
export const ASK_AI_VISIBLE = false;

/** The athlete's header and tab links. Ask AI shows only when it is visible and an AI provider is set. */
export function athleteLinks(aiOn: boolean): NavItem[] {
  return [
    { href: '/today', label: 'Today', icon: 'calendar' },
    { href: '/learn', label: 'Learn', icon: 'play' },
    { href: '/exercises', label: 'Exercises', desktop: true },
    { href: '/nutrition', label: 'Nutrition', desktop: true },
    { href: '/form-check', label: 'Form check', icon: 'camera' },
    { href: '/progress', label: 'Progress', icon: 'bars' },
    { href: '/coaching', label: 'Coaching', icon: 'user' },
    ...(aiOn && ASK_AI_VISIBLE ? [{ href: '/ask', label: 'Ask AI', icon: 'chat' } satisfies NavItem] : []),
  ];
}
