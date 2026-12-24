/**
 * "Add all to cart" on the wishlist (FC-31, US-21, docs/04 useAddAllToCart): every saved product
 * the cart lacks goes in with a quantity of 1, in one request, then a toast says how many and
 * names anything out of stock. Not optimistic and not queued offline: only the server knows the
 * stock, so the button is off while offline.
 */
import { qk, wishlistToCart } from '@freshcart/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { showAddManyToast } from '@/features/cart/addManyToast';
import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function useAddAllToCart() {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: () => wishlistToCart(supabase),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: qk.cart() });
      showAddManyToast(result, i18n.t('wishlist.alreadyInCart'));
    },
    onError: () => showToast({ message: i18n.t('wishlist.addAllFailed') }),
  });
}
