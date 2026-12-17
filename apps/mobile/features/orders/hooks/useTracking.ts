/**
 * Order tracking data (FC-27, docs/04 useOrder and useOrderEvents, ADR-039). The order and its
 * events are server state, so they live in the query cache (CLAUDE.md rule 2). New events arrive
 * over Realtime and are merged into the cached list by id; each time the channel (re)connects the
 * order and its events are read again, so nothing sent while the phone was offline is missed.
 * Coming back to the app refetches too (focusManager, lib/network.ts).
 */
import {
  fetchOrder,
  fetchOrderEvents,
  mergeOrderEvents,
  qk,
  subscribeOrderEvents,
} from '@freshcart/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { OrderEvent } from '@freshcart/types';

import { supabase } from '@/lib/supabase';

/** The order with its lines, slot and address; null when it does not exist or is not yours. */
export function useOrder(id: string) {
  return useQuery({
    queryKey: qk.order(id),
    queryFn: () => fetchOrder(supabase, id),
  });
}

/** The order's events, oldest first, kept up to date live while the screen is open. */
export function useOrderEvents(id: string) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: qk.orderEvents(id),
    queryFn: () => fetchOrderEvents(supabase, id),
    // Live data: a cached list is shown at once but always read again.
    staleTime: 0,
  });

  useEffect(
    () =>
      subscribeOrderEvents(supabase, id, {
        onEvent: (event) =>
          client.setQueryData<OrderEvent[]>(qk.orderEvents(id), (old = []) =>
            mergeOrderEvents(old, [event]),
          ),
        // Under qk.order(id), so this reads the order and its events again.
        onReady: () => void client.invalidateQueries({ queryKey: qk.order(id) }),
      }),
    [client, id],
  );

  return query;
}
