/**
 * What order history, details and reorder show (FC-30, US-42 to US-44). Pure, so it is tested without a
 * screen. Prices come from the order's snapshots, never today's catalog.
 */
import type { OrderItem, OrderStatus, ReorderResult } from '@freshcart/types';

import { STORE_TIME_ZONE } from '@/features/checkout/logic/slots';

/** Not yet delivered or cancelled: tracking still has something to show. */
export const isActive = (status: OrderStatus): boolean =>
  status !== 'delivered' && status !== 'cancelled';

/** What a line cost when it was bought. */
export const lineTotalCents = (item: Pick<OrderItem, 'unitPriceCents' | 'qty'>): number =>
  item.unitPriceCents * item.qty;

/** When the order was placed, on the store's clock: "16 Dec, 3:40 PM". */
export function placedAt(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: STORE_TIME_ZONE,
  }).format(new Date(iso));
}

/** The delivery day on the store's clock, with its weekday: "Tue 16 Dec". */
export function deliveryDay(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: STORE_TIME_ZONE,
  }).format(new Date(iso));
}

/** What a reorder did, for the message the shopper sees (US-44). */
export type ReorderOutcome =
  /** Something went into the cart; `missing` names the lines with no stock left. */
  | { kind: 'added'; count: number; missing: string[] }
  /** Nothing could be added: every line is out of stock or no longer sold. */
  | { kind: 'noneAvailable'; missing: string[] }
  /** Nothing to add: the cart already holds all that can be bought. */
  | { kind: 'alreadyInCart' };

export function reorderOutcome(result: ReorderResult): ReorderOutcome {
  const count = result.added.reduce((n, line) => n + line.qty, 0);
  const missing = result.unavailable.map((line) => line.name);
  if (count > 0) return { kind: 'added', count, missing };
  return missing.length > 0 ? { kind: 'noneAvailable', missing } : { kind: 'alreadyInCart' };
}
