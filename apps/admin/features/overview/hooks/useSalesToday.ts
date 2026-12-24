'use client';

import { fetchSalesByHour, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import type { SalesByHour } from '@freshcart/types';

import { getBrowserSupabase } from '@/lib/supabase/browser';

/** A new hour starts, and orders keep coming: the Overview refreshes every minute. */
export const SALES_REFRESH_MS = 60_000;

/** Today's sales by hour: first from the server render, then refreshed every minute. */
export function useSalesToday(initialSales: SalesByHour) {
  return useQuery({
    queryKey: qk.salesToday(),
    queryFn: () => fetchSalesByHour(getBrowserSupabase()),
    initialData: initialSales,
    refetchInterval: SALES_REFRESH_MS,
  });
}
