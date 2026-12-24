/**
 * One store day's delivery slots as server state (FC-24, docs/04 useSlots). Live enough for a
 * picker without Realtime (ADR-036): stale after 30 s, refetched on focus, and every 30 s while
 * a screen shows them, so a slot that fills up turns Full in front of the shopper.
 */
import { fetchSlots, qk } from '@freshcart/api';
import { skipToken, useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

export const SLOTS_REFRESH_MS = 30_000;

/** `day` is YYYY-MM-DD on the store's clock; `null` waits. */
export function useSlots(day: string | null) {
  return useQuery({
    queryKey: qk.slots(day ?? ''),
    queryFn: day === null ? skipToken : () => fetchSlots(supabase, day),
    staleTime: SLOTS_REFRESH_MS,
    refetchInterval: SLOTS_REFRESH_MS,
  });
}
