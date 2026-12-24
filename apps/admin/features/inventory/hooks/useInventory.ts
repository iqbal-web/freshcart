'use client';

import { fetchInventory, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import type { InventoryItem } from '@freshcart/types';

import { getBrowserSupabase } from '@/lib/supabase/browser';

/** Every product's stock: first from the server render, then from saves and refetches. */
export function useInventory(initialItems: InventoryItem[]) {
  return useQuery({
    queryKey: qk.inventory(),
    queryFn: () => fetchInventory(getBrowserSupabase()),
    initialData: initialItems,
  });
}
