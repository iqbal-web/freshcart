import type { Favorite, Product } from '@freshcart/types';

import { priceDropped, wasCents } from './wishlist';

const product: Product = {
  id: '00000000-0000-4000-8000-000000000001',
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  priceCents: 150,
  compareAtCents: null,
  imageUrl: null,
  available: 10,
};
const saved = (savedPriceCents: number, p: Partial<Product> = {}): Favorite => ({
  product: { ...product, ...p },
  savedPriceCents,
  createdAt: '2026-12-01T08:00:00.000Z',
});

describe('wasCents', () => {
  it('is the saved price when the price has dropped since', () => {
    expect(wasCents(saved(199))).toBe(199);
  });

  it('is the compare-at price when the product is on offer', () => {
    expect(wasCents(saved(150, { compareAtCents: 180 }))).toBe(180);
  });

  it('takes the higher of the two', () => {
    expect(wasCents(saved(199, { compareAtCents: 180 }))).toBe(199);
  });

  it('is null when the price is the same or higher than before', () => {
    expect(wasCents(saved(150))).toBeNull();
    expect(wasCents(saved(120))).toBeNull();
  });
});

describe('priceDropped', () => {
  it('follows wasCents', () => {
    expect(priceDropped(saved(199))).toBe(true);
    expect(priceDropped(saved(120))).toBe(false);
  });
});
