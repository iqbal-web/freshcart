'use client';

import { InventoryError, qk, setStock } from '@freshcart/api';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';

import type { InventoryItem, StockEdit, StockLevel } from '@freshcart/types';

import { getBrowserSupabase } from '@/lib/supabase/browser';

export const SET_STOCK_KEY = ['inventory', 'set-stock'] as const;

type Callbacks = {
  onSaved: (edit: StockEdit) => void;
  onRefused: (edit: StockEdit, error: InventoryError) => void;
};

function patch(
  items: InventoryItem[] | undefined,
  productId: string,
  change: Partial<StockLevel>,
): InventoryItem[] | undefined {
  return items?.map((item) => (item.productId === productId ? { ...item, ...change } : item));
}

/**
 * Saves a stock edit (US-61). The table shows the new count at once; the saved row then replaces
 * it, with any reservations made meanwhile. A refusal puts the old count back and refetches.
 */
export function useSetStock({ onSaved, onRefused }: Callbacks) {
  const queryClient = useQueryClient();
  const key = qk.inventory();
  return useMutation({
    mutationKey: SET_STOCK_KEY,
    mutationFn: (edit: StockEdit) => setStock(getBrowserSupabase(), edit),
    onMutate: async (edit) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient
        .getQueryData<InventoryItem[]>(key)
        ?.find((item) => item.productId === edit.productId);
      queryClient.setQueryData<InventoryItem[]>(key, (items) =>
        patch(items, edit.productId, { stockQty: edit.stockQty }),
      );
      return { before };
    },
    onSuccess: (level, edit) => {
      queryClient.setQueryData<InventoryItem[]>(key, (items) =>
        patch(items, edit.productId, level),
      );
      onSaved(edit);
    },
    onError: (error, edit, context) => {
      const before = context?.before;
      if (before) {
        queryClient.setQueryData<InventoryItem[]>(key, (items) =>
          patch(items, edit.productId, { stockQty: before.stockQty }),
        );
      }
      onRefused(
        edit,
        error instanceof InventoryError ? error : new InventoryError('unknown', error),
      );
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

/** Ids of the products whose stock is still being saved. */
export function useSavingProductIds(): string[] {
  return useMutationState({
    filters: { mutationKey: SET_STOCK_KEY, status: 'pending' },
    select: (mutation) => (mutation.state.variables as StockEdit).productId,
  });
}
