import type { CartItem, Coupon } from '@freshcart/types';

import { computeTotals, DELIVERY_FEE_CENTS, FREE_DELIVERY_THRESHOLD_CENTS } from './totals';

const line = (priceCents: number, qty: number, id = `p${priceCents}`): CartItem => ({
  product: {
    id,
    categoryId: 'c',
    name: id,
    slug: id,
    unit: 'each',
    priceCents,
    compareAtCents: null,
    imageUrl: null,
    available: 99,
  },
  qty,
});
const FRESH10: Coupon = { code: 'FRESH10', type: 'percent', value: 10, minOrderCents: 2000 };
const WELCOME5: Coupon = { code: 'WELCOME5', type: 'fixed', value: 500, minOrderCents: 0 };

describe('computeTotals', () => {
  it('is all zero for an empty cart, with no delivery fee', () => {
    expect(computeTotals([], FRESH10)).toEqual({
      itemCount: 0,
      subtotalCents: 0,
      discountCents: 0,
      deliveryFeeCents: 0,
      totalCents: 0,
      freeDeliveryRemainingCents: FREE_DELIVERY_THRESHOLD_CENTS,
      freeDeliveryProgress: 0,
      coupon: { kind: 'none' },
    });
  });

  it('adds lines in cents and charges delivery below $35 (US-13)', () => {
    const totals = computeTotals([line(129, 2), line(449, 1)], null);
    expect(totals).toMatchObject({
      itemCount: 3,
      subtotalCents: 707,
      deliveryFeeCents: DELIVERY_FEE_CENTS,
      totalCents: 707 + DELIVERY_FEE_CENTS,
      freeDeliveryRemainingCents: 3500 - 707,
    });
    expect(totals.freeDeliveryProgress).toBeCloseTo(707 / 3500);
  });

  it('makes delivery free from exactly $35', () => {
    expect(computeTotals([line(3499, 1)], null).deliveryFeeCents).toBe(DELIVERY_FEE_CENTS);
    const free = computeTotals([line(3500, 1)], null);
    expect(free).toMatchObject({ deliveryFeeCents: 0, freeDeliveryRemainingCents: 0 });
    expect(free.freeDeliveryProgress).toBe(1);
    expect(computeTotals([line(5000, 1)], null).freeDeliveryProgress).toBe(1);
  });

  it('takes 10% off with FRESH10 from $20, rounding down to the cent (US-14)', () => {
    const totals = computeTotals([line(2005, 1)], FRESH10);
    expect(totals.discountCents).toBe(200); // 200.5 rounds down, like place_order
    expect(totals.coupon).toEqual({ kind: 'applied', code: 'FRESH10', discountCents: 200 });
    expect(totals.totalCents).toBe(2005 - 200 + DELIVERY_FEE_CENTS);
  });

  it('says how much more to spend when below the minimum', () => {
    const totals = computeTotals([line(1500, 1)], FRESH10);
    expect(totals.discountCents).toBe(0);
    expect(totals.coupon).toEqual({ kind: 'belowMinimum', code: 'FRESH10', shortCents: 500 });
  });

  it('caps a fixed discount at the subtotal', () => {
    expect(computeTotals([line(300, 1)], WELCOME5)).toMatchObject({
      discountCents: 300,
      totalCents: DELIVERY_FEE_CENTS,
    });
    expect(computeTotals([line(4000, 1)], WELCOME5)).toMatchObject({
      discountCents: 500,
      totalCents: 3500,
    });
  });

  it('decides free delivery on the subtotal before the discount', () => {
    const totals = computeTotals([line(3600, 1)], FRESH10);
    expect(totals).toMatchObject({ discountCents: 360, deliveryFeeCents: 0, totalCents: 3240 });
  });
});
