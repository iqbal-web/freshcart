import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ComingSoon } from '@/features/shell/components/ComingSoon';

export const metadata: Metadata = { title: 'Products' };

export default async function Page() {
  await requireAdmin();
  return (
    <ComingSoon
      title="Products"
      body="Adding and editing products, with photos, arrives with FC-37."
    />
  );
}
