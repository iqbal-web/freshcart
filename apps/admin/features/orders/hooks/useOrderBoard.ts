'use client';

import { fetchOrderBoard, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import type { BoardOrder } from '@freshcart/types';

import { getBrowserSupabase } from '@/lib/supabase/browser';

/** The board's cards: first from the server render, then refreshed by Realtime and moves. */
export function useOrderBoard(initialCards: BoardOrder[]) {
  return useQuery({
    queryKey: qk.orderBoard(),
    queryFn: () => fetchOrderBoard(getBrowserSupabase()),
    initialData: initialCards,
  });
}
