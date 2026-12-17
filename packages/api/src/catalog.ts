/**
 * Catalog reads for Home (FC-15, docs/01 US-01). Each fetcher selects with the shared
 * `*_SELECT` string and parses rows through the mappers, so the zod schemas guard the boundary.
 * Row visibility is RLS's job: shoppers only ever receive active products and their own orders.
 */
import type { Category, Product } from '@freshcart/types';

import {
  CATEGORY_SELECT,
  type CategoryRow,
  mapCategory,
  mapProduct,
  PRODUCT_SELECT,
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
