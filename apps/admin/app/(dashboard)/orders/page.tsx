import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ComingSoon } from '@/features/shell/components/ComingSoon';

export const metadata: Metadata = { title: 'Orders' };

export default async function Page() {
  await requireAdmin();
  return (
    <ComingSoon
      title="Orders"
      body="The live orders board, with orders in columns by status, arrives with FC-35."
    />
  );
}
