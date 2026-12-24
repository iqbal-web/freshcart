import { fakeQueryClient } from '../test/fakeQuery';

import {
  CatalogError,
  fetchBuyAgain,
  fetchCategories,
  fetchDeals,
  fetchPopular,
  fetchProduct,
  fetchProducts,
  fetchProductsByIds,
  PRODUCTS_PAGE_SIZE,
  toPrefixQuery,
} from './catalog';
import { CATEGORY_SELECT, PRODUCT_DETAIL_SELECT, PRODUCT_SELECT, type ProductRow } from './mappers';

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

const filter = (over: Partial<Parameters<typeof fetchProducts>[1]> = {}) => ({
  q: '',
  category: 'all',
  sort: 'popular' as const,
  cursor: 0,
  ...over,
});

describe('toPrefixQuery', () => {
  it('matches every word as a prefix', () => {
    expect(toPrefixQuery('Ban')).toBe('ban:*');
    expect(toPrefixQuery('  whole   MILK ')).toBe('whole:* & milk:*');
  });

  it('drops tsquery syntax so input cannot break the query', () => {
    expect(toPrefixQuery("rice & !beans | (oat's):*")).toBe('rice:* & beans:* & oat:* & s:*');
    expect(toPrefixQuery('&|!:*()')).toBe('');
  });

  it('keeps Bangla words whole, vowel signs included', () => {
    expect(toPrefixQuery('দুধ চাল')).toBe('দুধ:* & চাল:*');
  });
});

describe('fetchProducts', () => {
  it('counts matches on the first page and sorts by popularity with a stable tie-break', async () => {
    const { client, calls } = fakeQueryClient({ data: [productRow(id(1))], error: null, count: 1 });
    const page = await fetchProducts(client, filter({ q: 'ban' }));

    expect(calls).toEqual([
      ['from', 'products'],
      ['select', PRODUCT_SELECT, { count: 'exact' }],
      ['textSearch', 'search', 'ban:*', { config: 'simple' }],
      ['order', 'popularity', { ascending: false }],
      ['order', 'id'],
      ['range', 0, PRODUCTS_PAGE_SIZE - 1],
    ]);
    expect(page).toMatchObject({ nextCursor: null, total: 1 });
    expect(page.items[0]?.id).toBe(id(1));
  });

  it('filters by category slug through the category join', async () => {
    const { client, calls } = fakeQueryClient({ data: [], error: null, count: 0 });
    await fetchProducts(client, filter({ category: 'bakery', sort: 'price_asc' }));

    expect(calls).toContainEqual([
      'select',
      `${PRODUCT_SELECT}, category:categories!inner(slug)`,
      { count: 'exact' },
    ]);
    expect(calls).toContainEqual(['eq', 'category.slug', 'bakery']);
    expect(calls).toContainEqual(['order', 'price_cents', { ascending: true }]);
    expect(calls.some(([m]) => m === 'textSearch')).toBe(false);
  });

  it('pages on by offset and skips the count after the first page', async () => {
    const full = Array.from({ length: PRODUCTS_PAGE_SIZE }, (_, i) => productRow(id(i + 10)));
    const { client, calls } = fakeQueryClient({ data: full, error: null, count: null });
    const page = await fetchProducts(client, filter({ cursor: 24, sort: 'price_desc' }));

    expect(calls).toContainEqual(['select', PRODUCT_SELECT, undefined]);
    expect(calls).toContainEqual(['range', 24, 47]);
    expect(page).toMatchObject({ nextCursor: 48, total: null });
  });

  it('throws a CatalogError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchProducts(client, filter())).rejects.toBeInstanceOf(CatalogError);
  });
});

describe('fetchProduct', () => {
  it('reads one product with its description and category', async () => {
    const { client, calls } = fakeQueryClient({
      data: { ...productRow(id(7)), description: 'Sweet and ripe.', category: { name: 'Fruit' } },
      error: null,
    });
    const product = await fetchProduct(client, id(7));

    expect(calls).toEqual([
      ['from', 'products'],
      ['select', PRODUCT_DETAIL_SELECT],
      ['eq', 'id', id(7)],
      ['maybeSingle'],
    ]);
    expect(product).toMatchObject({
      id: id(7),
      description: 'Sweet and ripe.',
      categoryName: 'Fruit',
      available: 8,
    });
  });

  it('is null when the product is gone or hidden', async () => {
    const { client } = fakeQueryClient({ data: null, error: null });
    await expect(fetchProduct(client, id(7))).resolves.toBeNull();
  });

  it('throws a CatalogError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchProduct(client, id(7))).rejects.toBeInstanceOf(CatalogError);
  });
});

describe('fetchProductsByIds', () => {
  it('reads live products for a guest cart', async () => {
    const { client, calls } = fakeQueryClient({ data: [productRow(id(1))], error: null });
    const products = await fetchProductsByIds(client, [id(1), id(2)]);
    expect(calls).toContainEqual(['in', 'id', [id(1), id(2)]]);
    expect(products.map((p) => p.id)).toEqual([id(1)]);
  });

  it('skips the request for an empty cart', async () => {
    const { client, calls } = fakeQueryClient({ data: [], error: null });
    await expect(fetchProductsByIds(client, [])).resolves.toEqual([]);
    expect(calls).toEqual([]);
  });
});
