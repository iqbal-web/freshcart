import { qk } from '@freshcart/api';

import type { Product } from '@freshcart/types';

import { findCachedProduct } from './cachedProduct';

import { createTestQueryClient } from '@/test/queryClient';

const product = (id: string, name: string): Product => ({
  id,
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name,
  slug: name.toLowerCase(),
  unit: '1 kg',
  priceCents: 199,
  compareAtCents: null,
  imageUrl: null,
  available: 5,
});

describe('findCachedProduct', () => {
  it('finds a product in a rail, a search page or Buy again', () => {
    const client = createTestQueryClient();
    client.setQueryData(qk.deals(), [product('a', 'Bananas')]);
    client.setQueryData(qk.products({ q: '', category: 'all', sort: 'popular', cursor: 0 }), {
      pages: [{ items: [product('b', 'Milk')], nextCursor: null, total: 1 }],
      pageParams: [0],
    });
    client.setQueryData(qk.buyAgain(), [product('c', 'Eggs')]);

    expect(findCachedProduct(client, 'a')?.name).toBe('Bananas');
    expect(findCachedProduct(client, 'b')?.name).toBe('Milk');
    expect(findCachedProduct(client, 'c')?.name).toBe('Eggs');
  });

  it('is undefined when no list has it', () => {
    expect(findCachedProduct(createTestQueryClient(), 'x')).toBeUndefined();
  });
});
