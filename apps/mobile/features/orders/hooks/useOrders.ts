/**
 * Order history as server state (FC-30, docs/04 useOrders): pages of the shopper's orders, newest
 * first, kept in the saved cache so history reads offline (US-15). Placing an order invalidates
 * `qk.orders()`, so a new order shows at the top.
 */
import { fetchOrders, qk } from '@freshcart/api';
import { useInfiniteQuery } from '@tanstack/react-query';

import { useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

export function useOrders() {
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;
  return useInfiniteQuery({
    queryKey: qk.orders(),
    queryFn: ({ pageParam }) => fetchOrders(supabase, userId ?? '', pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: userId !== null,
  });
}
