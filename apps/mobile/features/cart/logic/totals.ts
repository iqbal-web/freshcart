/**
 * Cart totals (US-13, US-14; docs/04 useCartTotals). Mirrors place_order exactly, so the total
 * the shopper sees is the total they pay: percent discounts round down to the cent, a fixed
 * discount never exceeds the subtotal, and delivery is free from $35 of subtotal before the
 * discount, otherwise $2.99. place_order recomputes it all on the server.
 */
import type { CartItem, Coupon } from '@freshcart/types';

export const FREE_DELIVERY_THRESHOLD_CENTS = 3500;
export const DELIVERY_FEE_CENTS = 299;

export type CouponStatus =
  | { kind: 'none' }
  | { kind: 'applied'; code: string; discountCents: number }
  /** The code is valid, but the subtotal is below its minimum order. */
  | { kind: 'belowMinimum'; code: string; shortCents: number };

export type CartTotals = {
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  /** How much more to spend for free delivery; 0 once reached. */
  freeDeliveryRemainingCents: number;
  /** 0 to 1, for the progress bar. */
  freeDeliveryProgress: number;
  coupon: CouponStatus;
};

function discountFor(subtotalCents: number, coupon: Coupon): number {
  return coupon.type === 'percent'
    ? Math.floor((subtotalCents * coupon.value) / 100)
    : Math.min(coupon.value, subtotalCents);
}

export function computeTotals(items: readonly CartItem[], coupon: Coupon | null): CartTotals {
  const itemCount = items.reduce((n, i) => n + i.qty, 0);
  const subtotalCents = items.reduce((sum, i) => sum + i.product.priceCents * i.qty, 0);

  let couponStatus: CouponStatus = { kind: 'none' };
  let discountCents = 0;
  if (coupon && subtotalCents > 0) {
    if (subtotalCents < coupon.minOrderCents) {
      couponStatus = {
        kind: 'belowMinimum',
        code: coupon.code,
        shortCents: coupon.minOrderCents - subtotalCents,
      };
    } else {
      discountCents = discountFor(subtotalCents, coupon);
      couponStatus = { kind: 'applied', code: coupon.code, discountCents };
    }
  }

  const isFree = subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS;
  const deliveryFeeCents = subtotalCents === 0 || isFree ? 0 : DELIVERY_FEE_CENTS;

  return {
    itemCount,
    subtotalCents,
    discountCents,
    deliveryFeeCents,
    totalCents: subtotalCents - discountCents + deliveryFeeCents,
    freeDeliveryRemainingCents: Math.max(0, FREE_DELIVERY_THRESHOLD_CENTS - subtotalCents),
    freeDeliveryProgress: Math.min(1, subtotalCents / FREE_DELIVERY_THRESHOLD_CENTS),
    coupon: couponStatus,
  };
}
