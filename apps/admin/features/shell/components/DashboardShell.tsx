import { SidebarNav } from './SidebarNav';

import type { ReactNode } from 'react';

import { SignOutButton } from '@/features/auth/components/SignOutButton';

type Props = { name: string | null; email: string; children: ReactNode };

/**
 * The admin frame (FC-34, docs/05 §8): a 240 px sidebar with the sections and who is signed in,
 * and the page in a main area up to 1240 px wide. "Skip to content" comes first for keyboard
 * users. On narrow windows the sidebar stacks above the page.
 */
export function DashboardShell({ name, email, children }: Props) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-label focus:text-ink"
      >
        Skip to content
      </a>
      <aside className="flex shrink-0 flex-col gap-6 border-b border-line bg-surface p-4 md:w-sidebar md:border-b-0 md:border-r">
        <p className="px-3 text-title text-brand">FreshCart</p>
        <SidebarNav />
        <div className="mt-auto flex flex-col gap-3 px-3">
          <div className="flex flex-col gap-1">
            {name ? <p className="text-label text-ink">{name}</p> : null}
            <p className="break-all text-caption text-ink-muted">{email}</p>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="w-full max-w-content flex-1 p-6 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
