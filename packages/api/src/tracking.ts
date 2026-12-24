/**
 * Order tracking (FC-27, US-40, docs/04 useOrder and useOrderEvents). The order and its events
 * are read once, then new events arrive over Supabase Realtime on channel `order:{id}`. RLS
 * decides who may read them: the shopper who placed the order, or an admin.
 *
 * Realtime can repeat an event, deliver one the first read already returned, or miss some while
 * the connection is down. So events are merged by id (`mergeOrderEvents`), and `onReady` fires
 * each time the channel (re)connects, for the caller to read the events again.
 */
import { OrderEvent, type TrackedOrder } from '@freshcart/types';

import {
  mapOrderEvent,
  mapTrackedOrder,
  ORDER_EVENT_SELECT,
  type OrderEventRow,
  TRACKED_ORDER_SELECT,
  type TrackedOrderRow,
} from './mappers';

import type { FreshCartClient } from './supabase';

export class OrderError extends Error {
  constructor(
    readonly what: 'order' | 'orders' | 'events',
    cause?: unknown,
  ) {
    super(`Order ${what} request failed`, { cause });
    this.name = 'OrderError';
  }
}

/** One order with its lines, slot and address, or null when it does not exist or is not yours. */
export async function fetchOrder(
  client: FreshCartClient,
  id: string,
): Promise<TrackedOrder | null> {
  const { data, error } = await client
    .from('orders')
    .select(TRACKED_ORDER_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new OrderError('order', error);
  return data ? mapTrackedOrder(data as unknown as TrackedOrderRow) : null;
}

/** The order's status changes, oldest first. */
export async function fetchOrderEvents(client: FreshCartClient, id: string): Promise<OrderEvent[]> {
  const { data, error } = await client
    .from('order_events')
    .select(ORDER_EVENT_SELECT)
    .eq('order_id', id)
    .order('created_at')
    .order('id');
  if (error) throw new OrderError('events', error);
  return (data as OrderEventRow[]).map(mapOrderEvent);
}

const byTime = (a: OrderEvent, b: OrderEvent) =>
  a.createdAt === b.createdAt ? a.id - b.id : Date.parse(a.createdAt) - Date.parse(b.createdAt);

/** `events` with `incoming` added, each event once (by id), oldest first. */
export function mergeOrderEvents(
  events: readonly OrderEvent[],
  incoming: readonly OrderEvent[],
): OrderEvent[] {
  const known = new Set(events.map((e) => e.id));
  const added = incoming.filter((e) => !known.has(e.id) && known.add(e.id));
  return added.length === 0 ? [...events] : [...events, ...added].sort(byTime);
}

type Listeners = {
  /** A new event for the order. Rows that do not parse are dropped. */
  onEvent: (event: OrderEvent) => void;
  /** The channel is connected, first or again: read the events to catch any missed. */
  onReady?: () => void;
};

/** Listens for the order's new events. Returns a function that stops listening. */
export function subscribeOrderEvents(
  client: FreshCartClient,
  id: string,
  { onEvent, onReady }: Listeners,
): () => void {
  const channel = client
    .channel(`order:${id}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'order_events', filter: `order_id=eq.${id}` },
      (payload: { new: unknown }) => {
        const row = payload.new as OrderEventRow;
        const event = OrderEvent.safeParse({
          id: row.id,
          orderId: row.order_id,
          status: row.status,
          note: row.note,
          createdAt: row.created_at,
        });
        if (event.success) onEvent(event.data);
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onReady?.();
    });
  return () => {
    void client.removeChannel(channel);
  };
}
