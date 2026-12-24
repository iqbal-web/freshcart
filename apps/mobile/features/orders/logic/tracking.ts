/**
 * What the tracking screen shows for an order (FC-27, US-40, ADR-039): where it is on the
 * five-step timeline and when it arrives. Pure, so it is tested without a screen.
 */
import type { OrderEvent, OrderStatus, TrackedOrder } from '@freshcart/types';

/** The timeline's steps, in order. Cash orders start confirmed (0010), card ones once paid. */
export const TRACKING_STEPS = ['placed', 'confirmed', 'picking', 'out', 'delivered'] as const;
export type TrackingStep = (typeof TRACKING_STEPS)[number];

/** Where `status` is on the timeline; `finished` once delivered. Null for a cancelled order. */
export function progressOf(status: OrderStatus): { current: number; finished: boolean } | null {
  switch (status) {
    case 'pending_payment':
      return { current: 0, finished: false };
    case 'paid':
      return { current: 1, finished: false };
    case 'picking':
      return { current: 2, finished: false };
    case 'out_for_delivery':
      return { current: 3, finished: false };
    case 'delivered':
      return { current: 4, finished: true };
    case 'cancelled':
      return null;
  }
}

/**
 * The order's status now: its newest event's, which arrives live, else the status it was read
 * with. Every status change inserts an event (docs/03), so the two agree once both are read.
 */
export const currentStatus = (order: TrackedOrder, events: readonly OrderEvent[]): OrderStatus =>
  events.at(-1)?.status ?? order.status;

/** When the order arrives, from its slot (ADR-039): there is no rider location to go by. */
export type Arrival =
  /** Not on its way yet: the slot window. */
  | { kind: 'window'; startsAt: string; endsAt: string }
  /** On its way: by the end of the slot. */
  | { kind: 'by'; endsAt: string }
  /** Delivered, at the time its event was made (null if that event has not been read). */
  | { kind: 'delivered'; at: string | null }
  | { kind: 'cancelled' };

export function arrivalOf(
  order: TrackedOrder,
  events: readonly OrderEvent[],
  status: OrderStatus = currentStatus(order, events),
): Arrival {
  const { startsAt, endsAt } = order.slot;
  switch (status) {
    case 'cancelled':
      return { kind: 'cancelled' };
    case 'delivered':
      return {
        kind: 'delivered',
        at: events.findLast((e) => e.status === 'delivered')?.createdAt ?? null,
      };
    case 'out_for_delivery':
      return { kind: 'by', endsAt };
    default:
      return { kind: 'window', startsAt, endsAt };
  }
}

/** Number of items in the order (units, not lines). */
export const itemCount = (order: TrackedOrder): number =>
  order.items.reduce((n, item) => n + item.qty, 0);
