/**
 * Cart reads and writes for signed-in shoppers (FC-18, docs/04 cart). Every quantity change goes
 * through the `set_cart_qty` RPC, which caps it at the stock left and returns what it stored
 * (US-11). A guest cart never reaches the server; the app keeps it on the device.
 */
import { type CartItem, Coupon } from '@freshcart/types';

import { CART_ITEM_SELECT, type CartItemRow, mapCartItem } from './mappers';

import type { FreshCartClient } from './supabase';

export type CartErrorCode = 'not_authenticated' | 'invalid_qty' | 'unknown';

export class CartError extends Error {
  constructor(
    readonly code: CartErrorCode,
    cause?: unknown,
  ) {
    super(`Cart request failed: ${code}`, { cause });
    this.name = 'CartError';
  }
}

const toCartErrorCode = (message: string | undefined): CartErrorCode =>
  message === 'not_authenticated' || message === 'invalid_qty' ? message : 'unknown';

/** The caller's cart lines, oldest first. Lines for products no longer sold are left out. */
export async function fetchCart(client: FreshCartClient): Promise<CartItem[]> {
  const { data, error } = await client
    .from('cart_items')
    .select(CART_ITEM_SELECT)
    .order('added_at');
  if (error) throw new CartError('unknown', error);
  // RLS hides inactive products, so their embed comes back null.
  const rows = (data ?? []) as unknown as (Omit<CartItemRow, 'product'> & {
    product: CartItemRow['product'] | null;
  })[];
  return rows.flatMap((r) => (r.product ? [mapCartItem({ ...r, product: r.product })] : []));
}

/**
 * Sets one line's quantity (0 removes it) and resolves to the quantity the server stored, which
 * is lower than `qty` when there is not enough stock (US-11).
 */
export async function setCartQty(
  client: FreshCartClient,
  productId: string,
  qty: number,
): Promise<number> {
  const { data, error } = await client.rpc('set_cart_qty', { p_product: productId, p_qty: qty });
  if (error) throw new CartError(toCartErrorCode(error.message), error);
  return data;
}

/**
 * A coupon's terms, or null when the code is unknown, expired or used up (US-14). The minimum
 * order is returned, not checked: the cart compares it with the subtotal as it changes.
 */
export async function validateCoupon(
  client: FreshCartClient,
  code: string,
): Promise<Coupon | null> {
  const { data, error } = await client.rpc('validate_coupon', { p_code: code });
  if (error) throw new CartError('unknown', error);
  const row = data[0];
  return row
    ? Coupon.parse({
        code: row.code,
        type: row.type,
        value: row.value,
        minOrderCents: row.min_order_cents,
      })
    : null;
}
