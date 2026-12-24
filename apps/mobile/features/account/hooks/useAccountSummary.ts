/**
 * The numbers at the top of Account (FC-32, US-50): orders placed, coupon savings and the order
 * "Buy again" repeats. Under `qk.orders()`, so placing an order refreshes them; kept in the
 * saved cache, so they read offline.
 */
import { fetchAccountSummary, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

export function useAccountSummary() {
  const { status } = useSession();
  return useQuery({
    queryKey: qk.accountSummary(),
    queryFn: () => fetchAccountSummary(supabase),
    enabled: status === 'signedIn',
  });
}
