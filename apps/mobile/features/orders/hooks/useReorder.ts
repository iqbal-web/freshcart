/**
 * Reorder (FC-30, US-44, docs/04 useReorder): a past order back in the cart, then a toast saying
 * how much went in and naming anything out of stock, with View cart. Not optimistic: only the
 * server knows the stock. Like the address writes, it does not queue offline ('always').
 */
import { qk, reorder } from '@freshcart/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { showAddManyToast } from '@/features/cart/addManyToast';
import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function useReorder() {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (orderId: string) => reorder(supabase, orderId),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: qk.cart() });
      showAddManyToast(result, i18n.t('orders.reorder.alreadyInCart'));
    },
    onError: () => showToast({ message: i18n.t('orders.reorder.failed') }),
  });
}
