/** Pure cart-line helpers, shared by the optimistic cache update, the guest cart and the badge. */
import { MAX_LINE_QTY } from '@freshcart/ui';

import type { CartItem, Product } from '@freshcart/types';

import type { GuestLine } from '../store';

import i18n from '@/lib/i18n';

/** The cart with `product` at `qty`: replaced in place, added at the end, or removed at 0. */
export function withQty(items: readonly CartItem[], product: Product, qty: number): CartItem[] {
  if (qty <= 0) return items.filter((i) => i.product.id !== product.id);
  if (items.some((i) => i.product.id === product.id)) {
    return items.map((i) => (i.product.id === product.id ? { product, qty } : i));
  }
  return [...items, { product, qty }];
}

/** Units in the cart, for the tab badge ("Cart, 3 items"). */
export const itemCount = (items: readonly CartItem[]) => items.reduce((n, i) => n + i.qty, 0);

export const quantityOf = (items: readonly CartItem[], productId: string) =>
  items.find((i) => i.product.id === productId)?.qty ?? 0;

/** US-11: says why the quantity just went down. */
export const shortageMessage = (name: string, stored: number) =>
  stored === 0
    ? i18n.t('cart.soldOut', { name })
    : i18n.t('cart.shortage', { count: stored, name });

/** Guest lines joined with live products, in the order they were added. Retired ones drop out. */
export function guestItems(lines: readonly GuestLine[], products: readonly Product[]): CartItem[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return lines.flatMap(({ productId, qty }) => {
    const product = byId.get(productId);
    return product ? [{ product, qty }] : [];
  });
}

/** Quantity after a guest line joins an account line on sign-in; the server caps it at stock. */
export const mergedQty = (accountQty: number, guestQty: number) =>
  Math.min(MAX_LINE_QTY, accountQty + guestQty);
