'use client';
/**
 * The sidebar's section links (FC-34). A client component only to read the current path, so
 * the current section is marked for sight (colour and weight) and for screen readers
 * (aria-current="page").
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAV_ITEMS, isCurrent } from '../nav';

const link =
  'flex min-h-touch items-center rounded-md px-3 text-label focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label }) => {
          const current = isCurrent(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`${link} ${
                  current
                    ? 'bg-surface-soft font-semibold text-brand-deep'
                    : 'text-ink-muted hover:bg-surface-soft hover:text-ink'
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
