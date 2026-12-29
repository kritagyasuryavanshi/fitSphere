'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { Icon, type IconName } from './icons';

/** desktop: in the header only; the phone tab bar has room for five. wideOnly: from 1280 px, where a long header has room. */
export type NavItem = { href: string; label: string; icon?: IconName; badge?: number; exact?: boolean; desktop?: boolean; wideOnly?: boolean; also?: string[] };

// A link is current on its own path and below it, so /coach/athletes/1 keeps "Athletes" marked.
// An exact link (like /coach) is current only on its own path, so it does not light up on /coach/programs.
function isCurrent(pathname: string, item: NavItem) {
  // also: pages reached from this tab that live elsewhere (Earnings sits under Clients).
  return pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`)) || !!item.also?.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** The desktop header links. The current one is underlined, as in the mockups. `wide`: a long list, shown from 1024 px only. */
export function HeaderLinks({ items, wide }: { items: NavItem[]; wide?: boolean }) {
  // On a dynamic route the path is request data, so it needs a Suspense boundary. The fallback marks no link.
  return (
    <Suspense fallback={<Links items={items} wide={wide} pathname="" />}>
      <CurrentLinks items={items} wide={wide} />
    </Suspense>
  );
}

function CurrentLinks({ items, wide }: { items: NavItem[]; wide?: boolean }) {
  return <Links items={items} wide={wide} pathname={usePathname()} />;
}

function Links({ items, wide, pathname }: { items: NavItem[]; wide?: boolean; pathname: string }) {
  return (
    <div className={`hidden flex-wrap gap-7 text-[16px] font-medium ${wide ? 'lg:flex lg:gap-4 lg:text-[15px] xl:gap-7 xl:text-[16px]' : 'md:flex lg:gap-4 lg:text-[15px] xl:gap-7 xl:text-[16px]'}`}>
      {items.map((item) => {
        const current = isCurrent(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            // A desktop-only link waits for 1024 px, so a tablet header does not wrap.
            className={`${item.wideOnly ? 'hidden 2xl:inline-flex' : item.desktop ? 'hidden lg:inline-flex' : 'inline-flex'} min-h-11 items-center gap-1.5 hover:text-ink`}
          >
            <span className="draw pb-0.5" data-current={current || undefined}>{item.label}</span>
            {item.badge ? <span className="rounded-pill bg-ink px-[7px] py-0.5 text-[12px] text-paper">{item.badge}</span> : null}
          </Link>
        );
      })}
    </div>
  );
}

/** The phone tab bar for athletes and coaches. Hidden on desktop, where the header holds the links. */
export function BottomTabs({ items, label }: { items: NavItem[]; label: string }) {
  return (
    <Suspense fallback={<Tabs items={items} label={label} pathname="" />}>
      <CurrentTabs items={items} label={label} />
    </Suspense>
  );
}

function CurrentTabs({ items, label }: { items: NavItem[]; label: string }) {
  return <Tabs items={items} label={label} pathname={usePathname()} />;
}

function Tabs({ items, label, pathname }: { items: NavItem[]; label: string; pathname: string }) {
  // Fixed, not sticky: iOS Safari moves a sticky bar late when its toolbar shrinks or grows, and taps then miss it.
  // The spacer in flow keeps the page's last lines clear of the bar. Both clear the iPhone home bar (safe area),
  // where a tap opens Safari's toolbar instead of the link.
  return (
    <>
      <div aria-hidden="true" className="h-[calc(63px+max(20px,env(safe-area-inset-bottom)))] flex-none md:hidden" />
      <nav
        aria-label={label}
        // Very large text can make the labels wider than the phone; then the bar scrolls sideways and nothing overlaps.
        className="fixed inset-x-0 bottom-0 z-30 flex touch-manipulation overflow-x-auto [scrollbar-width:none] border-t border-line bg-paper pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pb-[max(20px,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
      >
        {items.filter((item) => !item.desktop).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isCurrent(pathname, item) ? 'page' : undefined}
            className="flex min-h-14 min-w-[18%] flex-[1_0_auto] px-0.5 flex-col items-center justify-center gap-1 whitespace-nowrap text-[11px] min-[400px]:text-[12px] [-webkit-tap-highlight-color:transparent]"
          >
            <Tab item={item} current={isCurrent(pathname, item)} />
          </Link>
        ))}
      </nav>
    </>
  );
}

/** A tab marks itself the moment it is tapped, so a slow page still shows the tap landed. Labels stay on one line,
 * so the tabs keep their icons and labels level. Under 360 px a tab is as wide as its label needs, or long labels
 * (such as "Form check" for visitors) run into the next one. */
function Tab({ item, current }: { item: NavItem; current: boolean }) {
  const { pending } = useLinkStatus();
  const on = current || pending;
  return (
    <>
      {item.icon ? (
        <span className={`flex h-8 w-14 max-[359px]:w-10 items-center justify-center rounded-pill transition-colors duration-200 ${on ? 'bg-volt' : ''} ${pending ? 'animate-pulse' : ''}`}>
          <Icon name={item.icon} />
        </span>
      ) : null}
      <span className={on ? 'font-semibold text-ink' : 'font-medium text-muted'}>{item.label}</span>
    </>
  );
}
