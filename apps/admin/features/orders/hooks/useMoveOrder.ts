'use client';

import { BoardError, moveOrder, qk } from '@freshcart/api';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';

import type { BoardMove, BoardOrder } from '@freshcart/types';

import { withMove } from '../logic/board';

import { getBrowserSupabase } from '@/lib/supabase/browser';

export const MOVE_ORDER_KEY = ['orders', 'board', 'move'] as const;

type Callbacks = {
  onMoved: (move: BoardMove) => void;
  onRefused: (move: BoardMove, error: BoardError) => void;
};

/**
 * Moves a card one column forward (US-60). The card moves at once; if the database refuses, it
 * goes back and the board refetches, since a refusal usually means someone else moved it.
 */
export function useMoveOrder({ onMoved, onRefused }: Callbacks) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: MOVE_ORDER_KEY,
    mutationFn: (move: BoardMove) => moveOrder(getBrowserSupabase(), move),
    onMutate: async (move) => {
      await queryClient.cancelQueries({ queryKey: qk.orderBoard() });
      const before = queryClient.getQueryData<BoardOrder[]>(qk.orderBoard());
      if (before) {
        queryClient.setQueryData(qk.orderBoard(), withMove(before, move, new Date().toISOString()));
      }
      return { before };
    },
    onSuccess: (_data, move) => onMoved(move),
    onError: (error, move, context) => {
      if (context?.before) queryClient.setQueryData(qk.orderBoard(), context.before);
      onRefused(move, error instanceof BoardError ? error : new BoardError('unknown', error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.orderBoard() }),
  });
}

/** Ids of the orders whose move is still being saved, so their next move waits. */
export function useMovingOrderIds(): string[] {
  return useMutationState({
    filters: { mutationKey: MOVE_ORDER_KEY, status: 'pending' },
    select: (mutation) => (mutation.state.variables as BoardMove).orderId,
  });
}
