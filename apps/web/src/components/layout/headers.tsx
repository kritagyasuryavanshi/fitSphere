import { buttonClass } from '@fitsphere/ui';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { aiModel } from '@/lib/ai/model';
import { athleteLinks as linksFor } from '@/lib/athlete-links';
import { getViewer, type Viewer } from '@/lib/viewer';
import { Icon } from './icons';
import { BottomTabs, HeaderLinks, type NavItem } from './nav-links';

// Header links per audience, from the mockups (C-Landing, C-Today, C-CoachDash, R-Roles, and the phone tab bars).
// Only pages that exist: Programs returns with the marketplace (M4).
const publicLinks: NavItem[] = [
  { href: '/learn', label: 'Learn' },
  { href: '/exercises', label: 'Exercises' },
  { href: '/nutrition', label: 'Food' },
  { href: '/form-check', label: 'Form check' },
  { href: '/start', label: 'Start free' },
  { href: '/programs', label: 'Programs' },
  { href: '/coaches', label: 'Coaches' },
  // The footer and phone menu keep it; between 1024 and 1280 px eight links wrap the header.
  { href: '/for-coaches', label: 'For coaches', wideOnly: true },
];


// Each link shows only to the roles that can open it, so nobody is offered a page that says "not allowed".
function coachLinks(viewer: Viewer, desktop: boolean): NavItem[] {
  const links: NavItem[] = viewer.roles.includes('coach')
    ? [
        { href: '/coach', label: 'Athletes', icon: 'home', exact: true },
        { href: '/coach/programs', label: 'Programs', icon: 'calendar' },
        { href: '/coach/lessons', label: desktop ? 'My lessons' : 'Lessons', icon: 'play' },
        { href: '/coach/clients', label: 'Clients', icon: 'user', also: ['/coach/earnings', '/coach/reviews'] },
        { href: '/coach/profile', label: desktop ? 'Marketplace profile' : 'Profile', icon: 'search' },
      ]
    : [];
  // shortcut: the queue count arrives with the review queue (M2); the link shows only for reviewers.
  if (viewer.roles.includes('reviewer')) links.push({ href: '/review', label: desktop ? 'Review queue' : 'Review', icon: 'bars' });
  return links;
}

// The owner's pages, with the same links on a phone. They are apart from the coach links: together they were ten.
function adminLinks(viewer: Viewer, desktop: boolean): NavItem[] {
  const links: NavItem[] = [
    { href: '/admin', label: 'Overview', icon: 'home', exact: true },
    { href: '/admin/people', label: 'People', icon: 'user' },
    { href: '/admin/credentials', label: desktop ? 'Credential checks' : 'Checks', icon: 'search' },
    { href: '/admin/reports', label: 'Reports', icon: 'chat' },
    { href: '/admin/payouts', label: 'Payouts', icon: 'bars' },
  ];
  if (viewer.roles.includes('reviewer')) links.push({ href: '/review', label: desktop ? 'Review queue' : 'Review', icon: 'play' });
  return links;
}

function Logo({ badge }: { badge?: string }) {
  return (
    // The name wraps out of sight when very large text leaves no room, so the menu stays on the screen.
    <Link href="/" className="group flex h-9 min-w-0 flex-wrap items-center gap-x-2.5 overflow-hidden hover:text-ink">
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-[10px] bg-ink transition-transform duration-300 ease-out group-hover:rotate-[-8deg] md:size-9">
        <span className="size-3 rounded-full bg-volt" />
      </span>
      <span className="font-display text-[24px] uppercase max-[359px]:sr-only md:text-[28px]">FitSphere</span>
      {badge ? <span className="rounded-pill bg-volt px-2.5 py-1 text-[12px] font-semibold">{badge}</span> : null}
    </Link>
  );
}

function Frame({ label, logo, links, right }: { label: string; logo: ReactNode; links: ReactNode; right: ReactNode }) {
  return (
    // Fixed, with a spacer of its height in flow, so a screen below it is the whole window (taste-skill SR-2). A page
    // that opens with a .hero pulls it up under the header (-mt-[65px]). The spacer is a sibling of the header, so a
    // route Next keeps hidden after navigation hides both; a body:has() rule would still match the hidden header.
    <>
      <div aria-hidden="true" className="h-[65px] flex-none" />
      <header className="nav fixed inset-x-0 top-0 z-40 h-[65px] border-b border-line/80 bg-paper/85 backdrop-blur-md backdrop-saturate-150">
      <nav aria-label={label} className="wrap flex h-16 items-center justify-between gap-5">
        {logo}
        {links}
        <div className="flex flex-none items-center gap-1 md:gap-3">{right}</div>
      </nav>
      </header>
    </>
  );
}

function SearchLink() {
  return (
    <Link href="/search" aria-label="Search lessons and drills" className="flex size-11 items-center justify-center">
      <Icon name="search" />
    </Link>
  );
}

function Avatar({ viewer, label }: { viewer: Viewer; label: string }) {
  const initial = (viewer.name || viewer.email).trim().charAt(0).toUpperCase() || '?';
  return (
    <Link href="/account" aria-label={label} className="flex size-11 flex-none items-center justify-center rounded-full bg-ink text-[15px] font-semibold text-paper hover:text-paper">
      {initial}
    </Link>
  );
}

const avatarSlot = <span className="size-11" aria-hidden="true" />;

// Below 1024 px the visitor links do not fit, so the menu holds them.
const menuLink = (
  <Link href="/menu" aria-label="Menu" className="flex size-11 items-center justify-center lg:hidden">
    <Icon name="menu" />
  </Link>
);

const isAthlete = (viewer: Viewer | null) => !!viewer?.roles.includes('athlete');

async function PublicRight() {
  const viewer = await getViewer();
  if (viewer)
    return (
      <>
        <Avatar viewer={viewer} label={`${viewer.name || 'You'}, your account`} />
        {/* A signed-in athlete has the bottom tabs, so only others need the visitor menu. */}
        {isAthlete(viewer) ? null : menuLink}
      </>
    );
  return (
    <>
      <Link href="/sign-in" className={`${buttonClass({ variant: 'volt', size: 'small' })} md:min-h-12 md:px-7 md:text-[16px]`}>
        <span className="md:hidden">Join</span>
        <span className="hidden md:inline">Join free</span>
      </Link>
      {menuLink}
    </>
  );
}

// A signed-in athlete keeps the athlete links on public pages (Learn, Exercises, Nutrition), so Today is one tap away.
async function PublicLinks() {
  const viewer = await getViewer();
  return <HeaderLinks items={isAthlete(viewer) ? linksFor(aiModel() !== null) : publicLinks} wide />;
}

// The visitor's phone tab bar: only pages that work without an account. Join is in the header, once; the menu keeps the rest.
const visitorTabs: NavItem[] = [
  { href: '/', label: 'Home', icon: 'home', exact: true },
  { href: '/learn', label: 'Learn', icon: 'play' },
  { href: '/exercises', label: 'Exercises', icon: 'dumbbell' },
  { href: '/nutrition', label: 'Food', icon: 'bowl' },
  { href: '/form-check', label: 'Form check', icon: 'camera' },
];

async function AthleteTabs() {
  const viewer = await getViewer();
  if (!viewer) return <BottomTabs items={visitorTabs} label="Browse" />;
  return isAthlete(viewer) ? <BottomTabs items={linksFor(aiModel() !== null)} label="App" /> : null;
}

/** The phone tab bar on public pages: the athlete's own links, or the visitor's. Signed-in coaches and admins keep the menu. */
export function PublicTabs() {
  return (
    <Suspense fallback={null}>
      <AthleteTabs />
    </Suspense>
  );
}

/** Visitors: Learn, Exercises, Food, Form check, Programs, Coaches and For coaches; Join free; a menu on phones. Athletes: their own links. */
export function PublicHeader() {
  return (
    <Frame
      label="Main"
      logo={<Logo />}
      links={
        <Suspense fallback={<HeaderLinks items={publicLinks} wide />}>
          <PublicLinks />
        </Suspense>
      }
      right={
        <>
          <SearchLink />
          <Suspense fallback={avatarSlot}>
            <PublicRight />
          </Suspense>
        </>
      }
    />
  );
}

async function AthleteAvatar() {
  const viewer = await getViewer();
  if (!viewer) return avatarSlot;
  return (
    <>
      {/* Coaches who also train get a way back to their coach tools. */}
      {viewer.roles.includes('coach') ? (
        <Link href="/coach" className="px-1 text-[14px] font-medium underline underline-offset-4">
          Coach tools
        </Link>
      ) : viewer.roles.includes('admin') ? (
        // An owner who coaches gets there through the coach tools, so a small phone keeps one link here.
        <Link href="/admin" className="px-1 text-[14px] font-medium underline underline-offset-4">
          Owner
        </Link>
      ) : null}
      <Avatar viewer={viewer} label={`${viewer.name || 'You'}, your account`} />
    </>
  );
}

/** Athletes: Today, Explore (/learn), Train, Food and Progress, also as bottom tabs on phones. Desktop adds the rest. */
export function AthleteShell({ children }: { children: ReactNode }) {
  const athleteLinks = linksFor(aiModel() !== null);
  return (
    <>
      <Frame
        label="App"
        logo={<Logo />}
        links={<HeaderLinks items={athleteLinks} />}
        right={
          <>
            <span className="md:hidden">
              <SearchLink />
            </span>
            <Suspense fallback={avatarSlot}>
              <AthleteAvatar />
            </Suspense>
          </>
        }
      />
      <div className="flex-1">{children}</div>
      <BottomTabs items={athleteLinks} label="App" />
    </>
  );
}

async function CoachNav({ part, owner }: { part: 'links' | 'right' | 'tabs'; owner: boolean }) {
  const viewer = await getViewer();
  // Someone without the role sees no coach links while the page guard redirects them.
  if (!viewer || !viewer.roles.some((r) => r === 'coach' || r === 'admin')) return null;
  const admin = viewer.roles.includes('admin');
  if (owner && !admin) return null;
  const items = (desktop: boolean) => (owner ? adminLinks(viewer, desktop) : coachLinks(viewer, desktop));
  if (part === 'links') return <HeaderLinks items={items(true)} />;
  if (part === 'tabs') return <BottomTabs items={items(false)} label={owner ? 'Owner' : 'Coach'} />;
  // A coach who also trains gets "Train" on every screen size; other admins get the athlete site on desktop.
  return (
    <>
      {admin && !owner ? (
        <Link href="/admin" className="px-1 text-[14px] font-medium underline underline-offset-4">
          Owner
        </Link>
      ) : owner && viewer.roles.includes('coach') ? (
        <Link href="/coach" className="px-1 text-[14px] font-medium underline underline-offset-4">
          Coach
        </Link>
      ) : null}
      {viewer.roles.includes('athlete') ? (
        <Link href="/today" className="px-1 text-[14px] font-medium underline underline-offset-4">
          Train
        </Link>
      ) : admin ? (
        <Link href="/learn" className="hidden text-[14px] font-medium underline underline-offset-4 md:inline">
          Athlete site
        </Link>
      ) : null}
      <Avatar viewer={viewer} label={admin ? 'Admin account' : 'Your account'} />
    </>
  );
}

/** Coaches: Athletes, Programs, My lessons, and the review queue for reviewers. `owner`: the admin pages, with their own links. */
export function CoachShell({ children, owner = false }: { children: ReactNode; owner?: boolean }) {
  return (
    <>
      <Frame
        label={owner ? 'Owner' : 'Coach'}
        logo={<Logo badge={owner ? 'Owner' : 'Coach'} />}
        links={
          <Suspense fallback={null}>
            <CoachNav part="links" owner={owner} />
          </Suspense>
        }
        right={
          <Suspense fallback={avatarSlot}>
            <CoachNav part="right" owner={owner} />
          </Suspense>
        }
      />
      <div className="flex-1">{children}</div>
      <Suspense fallback={null}>
        <CoachNav part="tabs" owner={owner} />
      </Suspense>
    </>
  );
}
