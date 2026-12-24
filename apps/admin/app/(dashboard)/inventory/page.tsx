import { fetchInventory } from '@freshcart/api';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { InventoryTable } from '@/features/inventory/components/InventoryTable';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Inventory' };

/** The inventory table (FC-36): rows render on the server, then edits save from the browser. */
export default async function Page() {
  await requireAdmin();
  const items = await fetchInventory(await createServerSupabase());
  return <InventoryTable initialItems={items} />;
}
