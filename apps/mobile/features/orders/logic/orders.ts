/**
 * What order history and details show (FC-30, US-42 to US-44). Pure, so it is tested without a
 * screen. Prices come from the order's snapshots, never today's catalog.
 */
import type { OrderItem, OrderStatus } from '@freshcart/types';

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
