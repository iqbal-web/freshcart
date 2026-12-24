/**
 * Product → ProductCard props (docs/05 ProductCard). Pure, so labels and the deal maths are
 * unit-tested once and every list (Home rails, Search grid, wishlist) announces the same way.
 */
import { type ProductCard, type ProductCardData } from '@freshcart/ui';

import type { Product } from '@freshcart/types';

import type { ComponentProps } from 'react';

import i18n from '@/lib/i18n';
import { money } from '@/lib/money';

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
  const { t } = i18n;
  const name = p.name;
  const price = money(p.priceCents);
  const off = percentOff(p.priceCents, p.compareAtCents);
  const spokenPrice =
    off === null || p.compareAtCents === null
      ? price
      : t('product.priceDeal', { price, was: money(p.compareAtCents) });
  return {
    card: t('product.card', { name, unit: p.unit, price: spokenPrice }),
    price: spokenPrice,
    add: t('product.add', { name }),
    favourite: t('product.favourite', { name }),
    unfavourite: t('product.unfavourite', { name }),
    deal: off === null ? t('product.deal') : t('product.percentOff', { percent: off }),
    lowStock: t('product.lowStock', { count: p.available }),
    outOfStock: t('common.outOfStock'),
    stepper: {
      increase: t('product.stepperIncrease', { name }),
      decrease: t('product.stepperDecrease', { name }),
      remove: t('product.stepperRemove', { name }),
      value: (count) => t('product.stepperValue', { count, name }),
    },
  };
}
