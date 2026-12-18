import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ComingSoon } from '@/features/shell/components/ComingSoon';

export const metadata: Metadata = { title: 'Overview' };

/** Admin home (FC-34). */
export default async function Page() {
  await requireAdmin();
  return (
    <ComingSoon title="Overview" body="Today's sales and orders by hour arrive here with FC-38." />
  );
}
