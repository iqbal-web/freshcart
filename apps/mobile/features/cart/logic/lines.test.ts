import type { Product } from '@freshcart/types';

import { guestItems, itemCount, mergedQty, quantityOf, shortageMessage, withQty } from './lines';

const product = (n: number, name: string): Product => ({
  id: `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`,
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name,
  slug: name.toLowerCase(),
  unit: 'each',
  priceCents: 100,
  compareAtCents: null,
  imageUrl: null,
  available: 10,
});
const milk = product(1, 'Milk');
const eggs = product(2, 'Eggs');

describe('withQty', () => {
  it('adds, updates in place and removes', () => {
    const added = withQty([], milk, 1);
    const both = withQty(added, eggs, 2);
    expect(withQty(both, milk, 3).map((i) => [i.product.name, i.qty])).toEqual([
      ['Milk', 3],
      ['Eggs', 2],
    ]);
    expect(withQty(both, milk, 0).map((i) => i.product.name)).toEqual(['Eggs']);
  });
});

describe('counts', () => {
  const items = [
    { product: milk, qty: 2 },
    { product: eggs, qty: 1 },
  ];
  it('counts units and finds a line', () => {
    expect(itemCount(items)).toBe(3);
    expect(quantityOf(items, eggs.id)).toBe(1);
    expect(quantityOf(items, 'missing')).toBe(0);
  });
});

describe('shortageMessage (US-11)', () => {
  it('explains a lower quantity or a sell-out', () => {
    expect(shortageMessage('Avocado', 3)).toBe("Only 3 Avocado left, so we've updated your cart");
    expect(shortageMessage('Avocado', 0)).toBe(
      "Avocado just sold out, so it's no longer in your cart",
    );
  });
});

describe('guestItems', () => {
  it('keeps the order lines were added and drops retired products', () => {
    const lines = [
      { productId: eggs.id, qty: 2 },
      { productId: 'retired', qty: 1 },
      { productId: milk.id, qty: 1 },
    ];
    expect(guestItems(lines, [milk, eggs]).map((i) => [i.product.name, i.qty])).toEqual([
      ['Eggs', 2],
      ['Milk', 1],
    ]);
  });
});

describe('mergedQty', () => {
  it('adds the guest quantity, up to the line limit', () => {
    expect(mergedQty(2, 3)).toBe(5);
    expect(mergedQty(90, 20)).toBe(99);
  });
});
