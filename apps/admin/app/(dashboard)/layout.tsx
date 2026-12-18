import type { ReactNode } from 'react';

import { requireAdmin } from '@/features/auth/dal';
import { DashboardShell } from '@/features/shell/components/DashboardShell';
import { QueryProvider } from '@/features/shell/components/QueryProvider';

/**
 * Every admin page sits in this frame (FC-34). Only admins see it (US-63). Layouts do not run
 * again on every navigation, so each page also calls `requireAdmin()` (memoised per render).
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return (
    <DashboardShell name={admin.name} email={admin.email}>
      <QueryProvider>{children}</QueryProvider>
    </DashboardShell>
  );
}
