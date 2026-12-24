/**
 * What the wishlist shows about price (FC-31, US-21). Pure, so it is tested without a screen.
 */
import type { Favorite } from '@freshcart/types';

/**
 * The higher earlier price to strike through, or null: the price when saved if it has dropped
 * since, or the compare-at price when the product is on offer, whichever is higher.
 */
export function wasCents({ product, savedPriceCents }: Favorite): number | null {
  const was = Math.max(savedPriceCents, product.compareAtCents ?? 0);
  return was > product.priceCents ? was : null;
}

/** "Price dropped": cheaper than when saved, or on offer now. */
export const priceDropped = (favorite: Favorite): boolean => wasCents(favorite) !== null;
