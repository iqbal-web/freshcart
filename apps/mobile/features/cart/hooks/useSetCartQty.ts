/**
 * Optimistic cart writes (US-10, US-11, docs/04 useSetCartQty). The cart updates at once; when
 * the server stores less than asked (not enough stock), the line rolls back to what it stored
 * and a toast says why. Writes run one at a time (one mutation scope), so a fast run of taps
 * reaches the server in order.
 *
 * Offline (US-15), a signed-in write pauses after its optimistic update and is persisted with
 * the query cache; it replays on reconnect, even after a restart, through the mutation defaults
 * registered at startup. A guest write never needs the network, so it always runs.
 */
import { qk, setCartQty } from '@freshcart/api';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import type { CartItem, Product } from '@freshcart/types';

import { shortageMessage, withQty } from '../logic/lines';
import { SET_ACCOUNT_CART_QTY, SET_CART_QTY, SET_GUEST_CART_QTY } from '../mutationKeys';
import { useGuestCart } from '../store';

import { cartKey, useCartQuantity } from './useCart';

import { useSession } from '@/features/auth/session';
import { showToast } from '@/features/feedback/toastStore';
import { supabase } from '@/lib/supabase';

export type SetCartQty = { product: Product; qty: number };

const writeAccountLine = ({ product, qty }: SetCartQty) => setCartQty(supabase, product.id, qty);

/**
 * What a queued account write needs when it replays after a restart, when the screen that
 * started it (and its callbacks) is gone: the write itself, then a fresh cart.
 */
export function registerCartMutationDefaults(client: QueryClient): void {
  client.setMutationDefaults(SET_ACCOUNT_CART_QTY, {
    mutationFn: writeAccountLine,
    scope: { id: 'cart' },
    onSettled: () => client.invalidateQueries({ queryKey: qk.cart() }),
  });
}

/** A guest's write: capped at the stock the app last saw; checkout checks again. */
function writeGuestLine({ product, qty }: SetCartQty): number {
  const stored = Math.min(qty, Math.max(0, product.available));
  useGuestCart.getState().setQty(product.id, stored);
  return stored;
}

export function useSetCartQty() {
  const client = useQueryClient();
  const { status } = useSession();
  const key = cartKey(status);
  const isSignedIn = status === 'signedIn';

  return useMutation({
    mutationKey: isSignedIn ? SET_ACCOUNT_CART_QTY : SET_GUEST_CART_QTY,
    scope: { id: 'cart' },
    networkMode: isSignedIn ? 'online' : 'always',
    mutationFn: async (vars: SetCartQty) =>
      isSignedIn ? writeAccountLine(vars) : writeGuestLine(vars),
    onMutate: async ({ product, qty }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<CartItem[]>(key);
      client.setQueryData<CartItem[]>(key, (items) => withQty(items ?? [], product, qty));
      return { previous };
    },
    onSuccess: (stored, { product, qty }) => {
      if (stored >= qty) return;
      client.setQueryData<CartItem[]>(key, (items) =>
        withQty(items ?? [], { ...product, available: stored }, stored),
      );
      showToast({ message: shortageMessage(product.name, stored) });
      // The lists and the detail screen showed more stock than there is.
      void client.invalidateQueries({ queryKey: ['products'] });
      void client.invalidateQueries({ queryKey: qk.product(product.id) });
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      showToast({ message: "Couldn't update your cart. Check your connection and try again." });
    },
    onSettled: () => {
      // Refetch once the last queued write is done, so an older answer never overwrites a
      // newer optimistic value.
      if (isSignedIn && client.isMutating({ mutationKey: SET_CART_QTY }) === 1) {
        void client.invalidateQueries({ queryKey: key });
      }
    },
  });
}

/** One product's quantity in the cart and the card/detail actions on it. */
export function useCartLine(product: Product) {
  const quantity = useCartQuantity(product.id);
  const { mutate } = useSetCartQty();
  return {
    quantity,
    add: () => mutate({ product, qty: quantity + 1 }),
    change: (qty: number) => mutate({ product, qty }),
  };
}
