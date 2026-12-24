/**
 * The orders board's pure logic (FC-35, US-60, ADR-049): its columns, cards grouped into them,
 * a move applied ahead of the server, and the words the board shows and announces.
 */
import { BoardStatus, nextBoardStatus, type BoardMove, type BoardOrder } from '@freshcart/types';

import type { BoardErrorCode } from '@freshcart/api';

/** The store keeps Dhaka time (`store_time_zone()`, migration 0009, ADR-036). */
export const STORE_TIME_ZONE = 'Asia/Dhaka';

export const COLUMN_TITLES: Record<BoardStatus, string> = {
  paid: 'Paid',
  picking: 'Picking',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};

/** One column per status, in the order an order moves through them. */
export const COLUMNS = BoardStatus.options;

export function groupByStatus(cards: readonly BoardOrder[]): Record<BoardStatus, BoardOrder[]> {
  const groups: Record<BoardStatus, BoardOrder[]> = {
    paid: [],
    picking: [],
    out_for_delivery: [],
    delivered: [],
  };
  for (const card of cards) groups[card.status].push(card);
  return groups;
}

/** The board as it will be once `move` is saved: shown at once, put back if the save fails. */
export function withMove(
  cards: readonly BoardOrder[],
  move: BoardMove,
  movedAt: string,
): BoardOrder[] {
  return cards.map((card) =>
    card.id === move.orderId && card.status === move.from
      ? { ...card, status: move.to, movedAt }
      : card,
  );
}

/** A dragged card can land only in the next column: moves go one step forward (ADR-049). */
export function canDrop(from: BoardStatus, to: BoardStatus): boolean {
  return nextBoardStatus(from) === to;
}

/** The button under a card, or null in the last column. */
export function moveLabel(status: BoardStatus): string | null {
  const next = nextBoardStatus(status);
  return next === null ? null : `Move to ${COLUMN_TITLES[next]}`;
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: STORE_TIME_ZONE,
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: STORE_TIME_ZONE,
});

/**
 * The delivery window on the store clock, e.g. "Fri 18 Dec, 10:00–12:00". A fixed locale and
 * time zone, so the server and the browser render the same text.
 */
export function formatSlot(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  return `${dayFormat.format(start)}, ${timeFormat.format(start)}–${timeFormat.format(new Date(endsAt))}`;
}

export function itemCountLabel(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}

/** What the board says when a move is refused. The board refreshes either way. */
export function moveErrorMessage(code: BoardErrorCode, number: string): string {
  switch (code) {
    case 'stale_status':
      return `${number} had already moved. The board now shows where it is.`;
    case 'order_not_found':
      return `${number} is no longer on the board.`;
    case 'not_admin':
      return 'Your account can no longer move orders. Sign in again as an admin.';
    case 'invalid_transition':
      return `${number} can only move one step forward.`;
    case 'unknown':
      return `Could not move ${number}. Check your connection and try again.`;
  }
}
