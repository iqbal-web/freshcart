/**
 * Moves a guest's cart into the account's cart on sign-in (US-A6: "the cart is kept"). Each
 * guest line is added to any line the account already has; the server caps it at stock. A line
 * is dropped from the device only after its write succeeds, so a retry never adds it twice.
 */
import { fetchCart, setCartQty, type FreshCartClient } from '@freshcart/api';

import { mergedQty } from './lines';

import type { GuestLine } from '../store';

export async function mergeGuestCart(
  client: FreshCartClient,
  lines: readonly GuestLine[],
  onLineMerged: (productId: string) => void,
): Promise<void> {
  if (lines.length === 0) return;
  const account = await fetchCart(client);
  for (const line of lines) {
    const accountQty = account.find((i) => i.product.id === line.productId)?.qty ?? 0;
    await setCartQty(client, line.productId, mergedQty(accountQty, line.qty));
    onLineMerged(line.productId);
  }
}
