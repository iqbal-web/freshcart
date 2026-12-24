/**
 * The toast after adding several products at once (reorder, "Add all to cart"): how many went
 * in, naming anything out of stock, with View cart. `alreadyInCart` is the caller's own words
 * for "nothing new to add".
 */
import { router } from 'expo-router';

import type { ReorderResult } from '@freshcart/types';

import { addManyOutcome } from './logic/addMany';

import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';

export function showAddManyToast(result: ReorderResult, alreadyInCart: string): void {
  const outcome = addManyOutcome(result);
  const viewCart = { label: i18n.t('product.viewCart'), onPress: () => router.navigate('/cart') };
  switch (outcome.kind) {
    case 'added':
      showToast({
        message:
          outcome.missing.length === 0
            ? i18n.t('cart.addMany.added', { count: outcome.count })
            : i18n.t('cart.addMany.addedSome', {
                count: outcome.count,
                names: outcome.missing.join(', '),
              }),
        action: viewCart,
      });
      return;
    case 'noneAvailable':
      showToast({
        message: i18n.t('cart.addMany.noneAvailable', { names: outcome.missing.join(', ') }),
      });
      return;
    case 'alreadyInCart':
      showToast({ message: alreadyInCart, action: viewCart });
  }
}
