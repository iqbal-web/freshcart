/**
 * Reorder (FC-30, US-44, docs/04 useReorder): a past order back in the cart, then a toast saying
 * how much went in and naming anything out of stock, with View cart. Not optimistic: only the
 * server knows the stock. Like the address writes, it does not queue offline ('always').
 */
import { qk, reorder } from '@freshcart/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { reorderOutcome } from '../logic/orders';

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
      const outcome = reorderOutcome(result);
      const viewCart = {
        label: i18n.t('product.viewCart'),
        onPress: () => router.navigate('/cart'),
      };
      switch (outcome.kind) {
        case 'added':
          showToast({
            message:
              outcome.missing.length === 0
                ? i18n.t('orders.reorder.added', { count: outcome.count })
                : i18n.t('orders.reorder.addedSome', {
                    count: outcome.count,
                    names: outcome.missing.join(', '),
                  }),
            action: viewCart,
          });
          return;
        case 'noneAvailable':
          showToast({
            message: i18n.t('orders.reorder.noneAvailable', { names: outcome.missing.join(', ') }),
          });
          return;
        case 'alreadyInCart':
          showToast({ message: i18n.t('orders.reorder.alreadyInCart'), action: viewCart });
      }
    },
    onError: () => showToast({ message: i18n.t('orders.reorder.failed') }),
  });
}
