import type { Product } from '@freshcart/types';

import { useSetCartQty } from './useSetCartQty';

import { showToast } from '@/features/feedback/toastStore';

/** Removes a line and offers Undo in the toast (US-12; the toast stays 4 s with an action). */
export function useRemoveLine() {
  const { mutate } = useSetCartQty();
  return (product: Product, previousQty: number) => {
    mutate({ product, qty: 0 });
    showToast({
      message: `Removed ${product.name}`,
      action: { label: 'Undo', onPress: () => mutate({ product, qty: previousQty }) },
    });
  };
}
