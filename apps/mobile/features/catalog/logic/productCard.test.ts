import type { Product } from '@freshcart/types';

import { cardLabels, percentOff, toCardData } from './productCard';

import i18n from '@/lib/i18n';

const bananas: Product = {
  id: '00000000-0000-4000-8000-000000000001',
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Bananas',
  slug: 'bananas',
  unit: '1 kg',
  priceCents: 199,
  compareAtCents: 249,
  imageUrl: null,
  available: 4,
};

describe('percentOff', () => {
  it('rounds the saving down', () => {
    expect(percentOff(199, 249)).toBe(20); // 20.08%
    expect(percentOff(179, 229)).toBe(21); // 21.8%
  });

  it('is null without a real discount', () => {
    expect(percentOff(199, null)).toBeNull();
    expect(percentOff(199, 199)).toBeNull();
    expect(percentOff(199, 150)).toBeNull();
  });
});

describe('toCardData', () => {
  it('shows what is still buyable as stock', () => {
    expect(toCardData(bananas)).toEqual({
      id: bananas.id,
      name: 'Bananas',
      unit: '1 kg',
      imageUrl: null,
      priceCents: 199,
      compareAtCents: 249,
      stockQty: 4,
    });
  });
});

describe('cardLabels', () => {
  it('announces the deal price against the old price', () => {
    const labels = cardLabels(bananas);
    expect(labels.card).toBe('Bananas, 1 kg, Now $1.99, was $2.49');
    expect(labels.deal).toBe('20% off');
    expect(labels.lowStock).toBe('Only 4 left');
    expect(labels.stepper.value(2)).toBe('2 Bananas in cart');
  });

  it('announces a plain price when there is no deal', () => {
    expect(cardLabels({ ...bananas, compareAtCents: null }).price).toBe('$1.99');
  });

  it('speaks Bangla with Bangla digits', async () => {
    await i18n.changeLanguage('bn');
    try {
      const labels = cardLabels(bananas);
      expect(labels.deal).toBe('২০% ছাড়');
      expect(labels.lowStock).toBe('মাত্র ৪টি বাকি');
      expect(labels.price).toContain('১.৯৯');
      expect(labels.stepper.value(2)).toBe('কার্টে ২টি Bananas');
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
