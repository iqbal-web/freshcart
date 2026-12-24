/**
 * Catalog reads for Home (FC-15, docs/01 US-01). Each fetcher selects with the shared
 * `*_SELECT` string and parses rows through the mappers, so the zod schemas guard the boundary.
 * Row visibility is RLS's job: shoppers only ever receive active products and their own orders.
 */
import type { Category, Product, ProductDetail, ProductFilter } from '@freshcart/types';

import {
  CATEGORY_SELECT,
  type CategoryRow,
  mapCategory,
  mapProduct,
  mapProductDetail,
  PRODUCT_DETAIL_SELECT,
  PRODUCT_SELECT,
  type ProductDetailRow,
  type ProductRow,
} from './mappers';

import type { FreshCartClient } from './supabase';

/** A PostgREST failure, with Supabase's message kept as the cause for logs and Sentry. */
export class CatalogError extends Error {
  constructor(what: string, cause: unknown) {
    super(`Could not load ${what}`, { cause });
    this.name = 'CatalogError';
  }
}

function rows<T>(what: string, result: { data: unknown; error: unknown }): T[] {
  if (result.error) throw new CatalogError(what, result.error);
  // Select strings are built at runtime, so supabase-js cannot infer the row type; the mapper
  // that receives these rows parses them with zod.
  return (result.data ?? []) as T[];
}

/** Top-level categories in their display order (Home chips, Search filter). */
export async function fetchCategories(client: FreshCartClient): Promise<Category[]> {
  const result = await client
    .from('categories')
    .select(CATEGORY_SELECT)
    .is('parent_id', null)
    .order('sort_order');
  return rows<CategoryRow>('categories', result).map(mapCategory);
}

/** "Deals this week": products with a compare-at price, most popular first. */
export async function fetchDeals(client: FreshCartClient, limit = 10): Promise<Product[]> {
  const result = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .not('compare_at_cents', 'is', null)
    .order('popularity', { ascending: false })
    .limit(limit);
  return rows<ProductRow>('deals', result).map(mapProduct);
}

/** "Popular near you": the most popular products that are not already in the deals rail. */
export async function fetchPopular(client: FreshCartClient, limit = 12): Promise<Product[]> {
  const result = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .is('compare_at_cents', null)
    .order('popularity', { ascending: false })
    .limit(limit);
  return rows<ProductRow>('popular products', result).map(mapProduct);
}

const BUY_AGAIN_SELECT = `created_at, order_items(product:products(${PRODUCT_SELECT}))`;
type BuyAgainRow = {
  created_at: string;
  /** `product` is null when the product was retired since (RLS hides inactive products). */
  order_items: { product: ProductRow | null }[];
};

/**
 * "Buy again": products from the shopper's recent orders, newest order first, each product
 * once. Signed-in only; RLS limits the orders to the caller's own.
 */
export async function fetchBuyAgain(
  client: FreshCartClient,
  { orders = 5, limit = 10 }: { orders?: number; limit?: number } = {},
): Promise<Product[]> {
  const result = await client
    .from('orders')
    .select(BUY_AGAIN_SELECT)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .limit(orders);

  const seen = new Set<string>();
  const products: Product[] = [];
  for (const order of rows<BuyAgainRow>('recent orders', result)) {
    for (const { product } of order.order_items) {
      if (!product || seen.has(product.id)) continue;
      seen.add(product.id);
      products.push(mapProduct(product));
      if (products.length === limit) return products;
    }
  }
  return products;
}

/** Search page size (docs/04). */
export const PRODUCTS_PAGE_SIZE = 24;

/**
 * Turns what the shopper typed into a prefix tsquery: `ban mil` → `ban:* & mil:*`, so results
 * appear while a word is still being typed. Only letters and digits survive, which keeps
 * tsquery syntax (`&`, `|`, `!`, `:`) out of user input. Empty when nothing searchable is left.
 */
export function toPrefixQuery(q: string): string {
  const terms = q.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return terms
    .slice(0, 6)
    .map((t) => `${t}:*`)
    .join(' & ');
}

const SORT: Record<ProductFilter['sort'], { column: string; ascending: boolean }> = {
  popular: { column: 'popularity', ascending: false },
  price_asc: { column: 'price_cents', ascending: true },
  price_desc: { column: 'price_cents', ascending: false },
};

export type ProductPage = {
  items: Product[];
  /** Offset of the next page, or null on the last page. */
  nextCursor: number | null;
  /** All matches for the filter; counted on the first page only. */
  total: number | null;
};

/**
 * One page of products for Search (FC-16, US-02): prefix full-text match on name and
 * description, optional top-level category (by slug), sort, offset paging. Ties break on id,
 * so pages never repeat or skip a product.
 */
export async function fetchProducts(
  client: FreshCartClient,
  filter: ProductFilter,
): Promise<ProductPage> {
  const byCategory = filter.category !== 'all';
  const select = byCategory ? `${PRODUCT_SELECT}, category:categories!inner(slug)` : PRODUCT_SELECT;
  const isFirstPage = filter.cursor === 0;

  let query = client.from('products').select(select, isFirstPage ? { count: 'exact' } : undefined);

  const tsquery = toPrefixQuery(filter.q);
  if (tsquery) query = query.textSearch('search', tsquery, { config: 'simple' });
  if (byCategory) query = query.eq('category.slug', filter.category);

  const { column, ascending } = SORT[filter.sort];
  const result = await query
    .order(column, { ascending })
    .order('id')
    .range(filter.cursor, filter.cursor + PRODUCTS_PAGE_SIZE - 1);

  const items = rows<ProductRow>('products', result).map(mapProduct);
  return {
    items,
    nextCursor: items.length === PRODUCTS_PAGE_SIZE ? filter.cursor + PRODUCTS_PAGE_SIZE : null,
    total: isFirstPage ? (result.count ?? null) : null,
  };
}

/**
 * One product for the detail screen (FC-17, US-03), or null when it does not exist or is no
 * longer sold (RLS hides inactive products from shoppers).
 */
export async function fetchProduct(
  client: FreshCartClient,
  id: string,
): Promise<ProductDetail | null> {
  const result = await client
    .from('products')
    .select(PRODUCT_DETAIL_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (result.error) throw new CatalogError('product', result.error);
  return result.data ? mapProductDetail(result.data as ProductDetailRow) : null;
}

/**
 * Products by id, for a guest cart kept on the device (FC-18): the app stores ids and
 * quantities, and reads live prices and stock from here. Missing or retired ids are left out.
 */
export async function fetchProductsByIds(
  client: FreshCartClient,
  ids: readonly string[],
): Promise<Product[]> {
  if (ids.length === 0) return [];
  const result = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .in('id', [...ids]);
  return rows<ProductRow>('products', result).map(mapProduct);
}
