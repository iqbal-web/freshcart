/**
 * The wishlist as server state (FC-31, US-20, docs/04 useFavorites). Kept in the saved cache, so
 * it reads offline (US-15). A guest has no wishlist: the query stays off and hearts show empty.
 */
import { fetchFavorites, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

export function useFavorites() {
  const { status } = useSession();
  return useQuery({
    queryKey: qk.favorites(),
    queryFn: () => fetchFavorites(supabase),
    enabled: status === 'signedIn',
  });
}

/** Whether a product is on the wishlist; false for a guest or before the list has loaded. */
export function useIsFavourite(productId: string): boolean {
  const { data } = useFavorites();
  return data?.some((f) => f.product.id === productId) ?? false;
}
