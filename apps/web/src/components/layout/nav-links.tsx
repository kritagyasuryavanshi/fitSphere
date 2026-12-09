'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { Icon, type IconName } from './icons';

/** desktop: in the header only; the phone tab bar has room for five. wideOnly: from 1280 px, where a long header has room. */
export type NavItem = { href: string; label: string; icon?: IconName; badge?: number; exact?: boolean; desktop?: boolean; wideOnly?: boolean };

// A link is current on its own path and below it, so /coach/athletes/1 keeps "Athletes" marked.
// An exact link (like /coach) is current only on its own path, so it does not light up on /coach/programs.
function isCurrent(pathname: string, item: NavItem) {
  return pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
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
    <div className={`hidden flex-wrap gap-7 text-[16px] font-medium ${wide ? 'lg:flex lg:gap-4 lg:text-[15px] xl:gap-7 xl:text-[16px]' : 'md:flex'}`}>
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
  return (
    <nav aria-label={label} className="sticky bottom-0 z-30 flex border-t border-line bg-paper px-2 pb-5 pt-1.5 md:hidden">
      {items.filter((item) => !item.desktop).map((item) => {
        const current = isCurrent(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[12px] ${current ? 'font-semibold text-ink' : 'font-medium text-muted'}`}
          >
            {item.icon ? (
              <span className={`flex h-8 w-14 items-center justify-center rounded-pill transition-colors duration-200 ${current ? 'bg-volt' : ''}`}>
                <Icon name={item.icon} />
              </span>
            ) : null}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
