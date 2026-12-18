/**
 * Order history and reorder (FC-30, US-42, US-44, docs/04 useOrders, useReorder): the shopper's
 * orders, newest first, a page at a time. The cursor is the last order's `created_at`. Filtered
 * by user as well as by RLS, since RLS lets an admin read every order.
 */
import { ReorderResult, type OrderSummary } from '@freshcart/types';

import { mapOrderSummary, ORDER_SUMMARY_SELECT, type OrderSummaryRow } from './mappers';
import { OrderError } from './tracking';

import type { FreshCartClient } from './supabase';

export const ORDERS_PAGE_SIZE = 20;

export type OrderPage = {
  orders: OrderSummary[];
  /** `created_at` of the page's last order, or null on the last page. */
  nextCursor: string | null;
};

export async function fetchOrders(
  client: FreshCartClient,
  userId: string,
  cursor: string | null,
): Promise<OrderPage> {
  let query = client
    .from('orders')
    .select(ORDER_SUMMARY_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(ORDERS_PAGE_SIZE);
  if (cursor !== null) query = query.lt('created_at', cursor);

  const { data, error } = await query;
  if (error) throw new OrderError('orders', error);
  const orders = (data as unknown as OrderSummaryRow[]).map(mapOrderSummary);
  return {
    orders,
    nextCursor: orders.length === ORDERS_PAGE_SIZE ? (orders.at(-1)?.createdAt ?? null) : null,
  };
}

export type ReorderErrorCode = 'not_authenticated' | 'order_not_found' | 'unknown';

export class ReorderError extends Error {
  constructor(
    readonly code: ReorderErrorCode,
    cause?: unknown,
  ) {
    super(`Reorder failed: ${code}`, { cause });
    this.name = 'ReorderError';
  }
}

/**
 * Puts a past order back in the cart (US-44, migration 0014): each line on top of what the cart
 * holds, as far as stock allows. Says what was added and which lines had no stock left.
 */
export async function reorder(client: FreshCartClient, orderId: string): Promise<ReorderResult> {
  const { data, error } = await client.rpc('reorder', { p_order: orderId });
  if (error) {
    const code: ReorderErrorCode =
      error.message === 'not_authenticated' || error.message === 'order_not_found'
        ? error.message
        : 'unknown';
    throw new ReorderError(code, error);
  }
  const parsed = ReorderResult.safeParse(data);
  if (!parsed.success) throw new ReorderError('unknown', parsed.error);
  return parsed.data;
}
