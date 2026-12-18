import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ComingSoon } from '@/features/shell/components/ComingSoon';

export const metadata: Metadata = { title: 'Inventory' };

export default async function Page() {
  await requireAdmin();
  return (
    <ComingSoon title="Inventory" body="The stock table with inline edits arrives with FC-36." />
  );
}
