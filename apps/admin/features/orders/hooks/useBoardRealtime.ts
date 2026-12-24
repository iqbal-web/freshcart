'use client';

import { qk } from '@freshcart/api';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { MOVE_ORDER_KEY } from './useMoveOrder';

import { getBrowserSupabase } from '@/lib/supabase/browser';

/**
 * Keeps the board live (US-60, docs/04 Realtime): any change to `orders` (a new paid order,
 * a move by another manager or the rider) refetches the board. While this tab is saving a move
 * it waits, so a refetch cannot undo the card it just moved; the move refetches when it ends.
 */
export function useBoardRealtime(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    const client = getBrowserSupabase();
    const channel = client
      .channel('admin-orders-board')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        if (queryClient.isMutating({ mutationKey: MOVE_ORDER_KEY }) > 0) return;
        void queryClient.invalidateQueries({ queryKey: qk.orderBoard() });
      })
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [queryClient]);
}
