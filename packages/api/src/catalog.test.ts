import { fakeQueryClient } from '../test/fakeQuery';

import { CatalogError, fetchBuyAgain, fetchCategories, fetchDeals, fetchPopular } from './catalog';
import { CATEGORY_SELECT, PRODUCT_SELECT, type ProductRow } from './mappers';

const CAT_ID = '00000000-0000-4000-8000-0000000000c1';

function productRow(id: string, overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    id,
    category_id: CAT_ID,
    name: `Product ${id.slice(-2)}`,
    slug: `product-${id.slice(-2)}`,
    unit: '1 kg',
    price_cents: 199,
    compare_at_cents: null,
    image_url: null,
    inventory: { stock_qty: 10, reserved_qty: 2 },
    ...overrides,
  };
}

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

describe('fetchCategories', () => {
  it('reads top-level categories in display order', async () => {
    const { client, calls } = fakeQueryClient({
      data: [
        { id: CAT_ID, parent_id: null, name: 'Fruit', slug: 'fruit', icon: null, sort_order: 1 },
      ],
      error: null,
    });
    const categories = await fetchCategories(client);

    expect(calls).toEqual([
      ['from', 'categories'],
      ['select', CATEGORY_SELECT],
      ['is', 'parent_id', null],
      ['order', 'sort_order'],
    ]);
    expect(categories).toEqual([
      { id: CAT_ID, parentId: null, name: 'Fruit', slug: 'fruit', icon: null, sortOrder: 1 },
    ]);
  });

  it('throws a CatalogError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchCategories(client)).rejects.toBeInstanceOf(CatalogError);
  });
});

describe('fetchDeals', () => {
  it('reads discounted products, most popular first', async () => {
    const { client, calls } = fakeQueryClient({
      data: [productRow(id(1), { compare_at_cents: 249 })],
      error: null,
    });
    const deals = await fetchDeals(client, 8);

    expect(calls).toEqual([
      ['from', 'products'],
      ['select', PRODUCT_SELECT],
      ['not', 'compare_at_cents', 'is', null],
      ['order', 'popularity', { ascending: false }],
      ['limit', 8],
    ]);
    expect(deals[0]).toMatchObject({ compareAtCents: 249, available: 8 });
  });
});

describe('fetchPopular', () => {
  it('reads popular products that are not deals', async () => {
    const { client, calls } = fakeQueryClient({ data: [productRow(id(2))], error: null });
    await fetchPopular(client);
    expect(calls).toContainEqual(['is', 'compare_at_cents', null]);
    expect(calls).toContainEqual(['limit', 12]);
  });
});

describe('fetchBuyAgain', () => {
  it('lists products from recent orders once each, newest order first', async () => {
    const { client, calls } = fakeQueryClient({
      data: [
        {
          created_at: '2026-12-16T10:00:00+00:00',
          order_items: [{ product: productRow(id(3)) }, { product: productRow(id(4)) }],
        },
        // An older order with a repeat and a product that was retired since.
        {
          created_at: '2026-12-01T10:00:00+00:00',
          order_items: [
            { product: productRow(id(3)) },
            { product: null },
            { product: productRow(id(5)) },
          ],
        },
      ],
      error: null,
    });
    const products = await fetchBuyAgain(client);

    expect(products.map((p) => p.id)).toEqual([id(3), id(4), id(5)]);
    expect(calls).toContainEqual(['neq', 'status', 'cancelled']);
    expect(calls).toContainEqual(['order', 'created_at', { ascending: false }]);
  });

  it('stops at the limit', async () => {
    const { client } = fakeQueryClient({
      data: [
        {
          created_at: '2026-12-16T10:00:00+00:00',
          order_items: [1, 2, 3].map((n) => ({ product: productRow(id(n)) })),
        },
      ],
      error: null,
    });
    await expect(fetchBuyAgain(client, { limit: 2 })).resolves.toHaveLength(2);
  });

  it('returns nothing for a shopper with no orders', async () => {
    const { client } = fakeQueryClient({ data: [], error: null });
    await expect(fetchBuyAgain(client)).resolves.toEqual([]);
  });
});
