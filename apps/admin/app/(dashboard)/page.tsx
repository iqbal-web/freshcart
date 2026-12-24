import { fetchSalesByHour } from '@freshcart/api';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { Overview } from '@/features/overview/components/Overview';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Overview' };

/** Today's sales and orders by hour (FC-38): rendered on the server, refreshed every minute. */
export default async function Page() {
  await requireAdmin();
  const sales = await fetchSalesByHour(await createServerSupabase());
  return <Overview initialSales={sales} />;
}
