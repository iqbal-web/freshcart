/**
 * The cart as server state (docs/04): the account's cart when signed in, the device cart for a
 * guest. Both live under qk.cart(), so invalidating ['cart'] refreshes whichever is showing.
 */
import { fetchCart, fetchProductsByIds, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import type { CartItem } from '@freshcart/types';

import { guestItems, itemCount, quantityOf } from '../logic/lines';
import { guestLinesWhenReady } from '../store';

import { type SessionStatus } from '@/features/auth/gate';
import { useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

export const cartKey = (status: SessionStatus) =>
  [...qk.cart(), status === 'signedIn' ? 'account' : 'guest'] as const;

async function fetchGuestCart(): Promise<CartItem[]> {
  const lines = await guestLinesWhenReady();
  const products = await fetchProductsByIds(
    supabase,
    lines.map((l) => l.productId),
  );
  return guestItems(lines, products);
}

export function useCart<T = CartItem[]>(select?: (items: CartItem[]) => T) {
  const { status } = useSession();
  return useQuery({
    queryKey: cartKey(status),
    queryFn: () => (status === 'signedIn' ? fetchCart(supabase) : fetchGuestCart()),
    enabled: status !== 'loading',
    ...(select ? { select } : {}),
  });
}

/** Units in the cart, for the tab badge. */
export const useCartCount = () => useCart(itemCount).data ?? 0;

/** How many of one product are in the cart (cards, detail screen). */
export const useCartQuantity = (productId: string) =>
  useCart((items) => quantityOf(items, productId)).data ?? 0;
