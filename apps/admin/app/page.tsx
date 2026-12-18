import { requireAdmin } from '@/features/auth/dal';
import { OverviewPlaceholder } from '@/features/overview/components/OverviewPlaceholder';

/** Admin home. Only admins get past `requireAdmin` (US-63); the sidebar layout follows. */
export default async function Page() {
  const admin = await requireAdmin();
  return <OverviewPlaceholder email={admin.email} />;
}
