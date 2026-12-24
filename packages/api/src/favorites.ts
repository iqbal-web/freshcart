/**
 * The wishlist (FC-31, US-20, US-21, docs/04 useFavorites / useToggleFavorite). Plain table
 * reads and writes: RLS keeps each user to their own rows. A saved product keeps the price it had
 * when saved, so the wishlist can say when it has dropped since.
 */
import { type Favorite, ReorderResult } from '@freshcart/types';

import { FAVORITE_SELECT, type FavoriteRow, mapFavorite } from './mappers';

import type { FreshCartClient } from './supabase';

export class FavoriteError extends Error {
  constructor(cause?: unknown) {
    super('Wishlist request failed', { cause });
    this.name = 'FavoriteError';
  }
}

/** The caller's saved products, newest first. Products no longer sold are left out. */
export async function fetchFavorites(client: FreshCartClient): Promise<Favorite[]> {
  const { data, error } = await client
    .from('favorites')
    .select(FAVORITE_SELECT)
    .order('created_at', { ascending: false });
  if (error) throw new FavoriteError(error);
  // RLS hides inactive products, so their embed comes back null.
  const rows = (data ?? []) as unknown as (Omit<FavoriteRow, 'product'> & {
    product: FavoriteRow['product'] | null;
  })[];
  return rows.flatMap((r) => (r.product ? [mapFavorite({ ...r, product: r.product })] : []));
}

/**
 * Saves a product at its price now. Saving one already saved changes nothing, so a replayed or
 * doubled tap keeps the first saved price.
 */
export async function addFavorite(
  client: FreshCartClient,
  userId: string,
  product: { id: string; priceCents: number },
): Promise<void> {
  const { error } = await client
    .from('favorites')
    .upsert(
      { user_id: userId, product_id: product.id, saved_price_cents: product.priceCents },
      { onConflict: 'user_id,product_id', ignoreDuplicates: true },
    );
  if (error) throw new FavoriteError(error);
}

/** Removes a saved product; removing one not saved changes nothing. */
export async function removeFavorite(client: FreshCartClient, productId: string): Promise<void> {
  const { error } = await client.from('favorites').delete().eq('product_id', productId);
  if (error) throw new FavoriteError(error);
}

/**
 * "Add all to cart" (US-21, migration 0015): each saved product the cart lacks goes in with a
 * quantity of 1, in one call. Says what was added and which saved products have no stock left.
 */
export async function wishlistToCart(client: FreshCartClient): Promise<ReorderResult> {
  const { data, error } = await client.rpc('wishlist_to_cart');
  if (error) throw new FavoriteError(error);
  const parsed = ReorderResult.safeParse(data);
  if (!parsed.success) throw new FavoriteError(parsed.error);
  return parsed.data;
}
