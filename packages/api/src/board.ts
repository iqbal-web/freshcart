/**
 * The admin orders board (FC-35, US-60, migration 0018, ADR-049): the cards in one call, and a
 * move one step forward that writes the order's event in the same transaction. Admin only; the
 * database refuses anyone else with `not_admin`.
 */
import { BoardMove, BoardOrder } from '@freshcart/types';
import { z } from 'zod';

import type { FreshCartClient } from './supabase';

export type BoardErrorCode =
  | 'not_admin'
  /** The order left the status the manager saw (another manager or the rider moved it). */
  | 'stale_status'
  | 'invalid_transition'
  | 'order_not_found'
  | 'unknown';

const KNOWN: readonly BoardErrorCode[] = [
  'not_admin',
  'stale_status',
  'invalid_transition',
  'order_not_found',
];

export class BoardError extends Error {
  constructor(
    readonly code: BoardErrorCode,
    cause?: unknown,
  ) {
    super(`Orders board failed: ${code}`, { cause });
    this.name = 'BoardError';
  }
}

function codeOf(error: { message: string }): BoardErrorCode {
  return KNOWN.find((code) => code === error.message) ?? 'unknown';
}

const BoardOrders = z.array(BoardOrder);

/** Every card on the board, earliest delivery slot first. */
export async function fetchOrderBoard(client: FreshCartClient): Promise<BoardOrder[]> {
  const { data, error } = await client.rpc('order_board');
  if (error) throw new BoardError(codeOf(error), error);
  const parsed = BoardOrders.safeParse(data);
  if (!parsed.success) throw new BoardError('unknown', parsed.error);
  return parsed.data;
}

/** Moves an order one column forward. Refused if it has already left `from`. */
export async function moveOrder(client: FreshCartClient, move: BoardMove): Promise<void> {
  const checked = BoardMove.safeParse(move);
  if (!checked.success) throw new BoardError('invalid_transition', checked.error);
  const { error } = await client.rpc('move_order', {
    p_order: move.orderId,
    p_from: move.from,
    p_to: move.to,
  });
  if (error) throw new BoardError(codeOf(error), error);
}
