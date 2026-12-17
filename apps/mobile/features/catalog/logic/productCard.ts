/**
 * Product → ProductCard props (docs/05 ProductCard). Pure, so labels and the deal maths are
 * unit-tested once and every list (Home rails, Search grid, wishlist) announces the same way.
 */
import { formatMoney, type ProductCard, type ProductCardData } from '@freshcart/ui';

import type { Product } from '@freshcart/types';

import type { ComponentProps } from 'react';

export const toCardData = (p: Product): ProductCardData => ({
  id: p.id,
  name: p.name,
  unit: p.unit,
  imageUrl: p.imageUrl,
  priceCents: p.priceCents,
  compareAtCents: p.compareAtCents,
  stockQty: p.available,
});

/** Whole-percent saving, rounded down so "20% off" is never more than the real discount. */
export function percentOff(priceCents: number, compareAtCents: number | null): number | null {
  if (compareAtCents === null || compareAtCents <= priceCents) return null;
  return Math.floor(((compareAtCents - priceCents) * 100) / compareAtCents);
}

export function cardLabels(p: Product): ComponentProps<typeof ProductCard>['labels'] {
  const price = formatMoney(p.priceCents);
  const off = percentOff(p.priceCents, p.compareAtCents);
  const spokenPrice =
    off === null || p.compareAtCents === null
      ? price
      : `Now ${price}, was ${formatMoney(p.compareAtCents)}`;
  return {
    card: `${p.name}, ${p.unit}, ${spokenPrice}`,
    price: spokenPrice,
    add: `Add ${p.name} to cart`,
    favourite: `Add ${p.name} to wishlist`,
    unfavourite: `Remove ${p.name} from wishlist`,
    deal: off === null ? 'Deal' : `${off}% off`,
    lowStock: `Only ${p.available} left`,
    outOfStock: 'Out of stock',
    stepper: {
      increase: `Add one more ${p.name}`,
      decrease: `Remove one ${p.name}`,
      remove: `Remove ${p.name} from cart`,
      value: (n) => `${n} ${p.name} in cart`,
    },
  };
}
