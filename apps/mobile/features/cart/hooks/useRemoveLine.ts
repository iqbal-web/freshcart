import type { Product } from '@freshcart/types';

import { useSetCartQty } from './useSetCartQty';

import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';

/** Removes a line and offers Undo in the toast (US-12; the toast stays 4 s with an action). */
export function useRemoveLine() {
  const { mutate } = useSetCartQty();
  return (product: Product, previousQty: number) => {
    mutate({ product, qty: 0 });
    showToast({
      message: i18n.t('cart.removed', { name: product.name }),
      action: { label: i18n.t('cart.undo'), onPress: () => mutate({ product, qty: previousQty }) },
    });
  };
}
