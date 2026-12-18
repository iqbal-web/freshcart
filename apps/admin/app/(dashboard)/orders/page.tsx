import { fetchOrderBoard } from '@freshcart/api';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { OrderBoard } from '@/features/orders/components/OrderBoard';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Orders' };

/** The orders board (FC-35): the first cards render on the server, then the board stays live. */
export default async function Page() {
  await requireAdmin();
  const cards = await fetchOrderBoard(await createServerSupabase());
  return <OrderBoard initialCards={cards} />;
}
