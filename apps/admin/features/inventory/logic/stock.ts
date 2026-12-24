/**
 * The inventory table's pure logic (FC-36, US-61, ADR-050): reading what a manager typed into a
 * stock cell, how much can still be sold, and the words the table shows and announces.
 */
import { MAX_STOCK, type InventoryItem } from '@freshcart/types';

import type { InventoryErrorCode } from '@freshcart/api';

/** The shop shows "Only N left" from this many down (US-03); the table flags the same rows. */
export const LOW_STOCK = 6;

export type StockInput = { ok: true; value: number } | { ok: false; error: string };

const count = new Intl.NumberFormat('en-GB');

/** Checks a typed stock count before anything is sent: a whole number, 0 up, covering orders. */
export function parseStock(input: string, reservedQty: number): StockInput {
  const text = input.trim();
  if (text === '') return { ok: false, error: 'Enter a stock count.' };
  if (/^-\s*\d/.test(text)) return { ok: false, error: 'Stock cannot be negative.' };
  if (!/^\d+$/.test(text)) return { ok: false, error: 'Use a whole number, like 12.' };
  const value = Number(text);
  if (value > MAX_STOCK)
    return { ok: false, error: `Stock can be at most ${count.format(MAX_STOCK)}.` };
  if (value < reservedQty) return { ok: false, error: belowReserved(reservedQty) };
  return { ok: true, value };
}

function belowReserved(reservedQty: number): string {
  return `Placed orders hold ${count.format(reservedQty)}, so stock cannot go below that.`;
}

export type Availability = { available: number; level: 'out' | 'low' | 'in' };

/** What shoppers can still buy: stock not held by placed orders. */
export function availability(item: Pick<InventoryItem, 'stockQty' | 'reservedQty'>): Availability {
  const available = Math.max(0, item.stockQty - item.reservedQty);
  const level = available === 0 ? 'out' : available <= LOW_STOCK ? 'low' : 'in';
  return { available, level };
}

export const LEVEL_LABELS: Record<Availability['level'], string> = {
  out: 'Out of stock',
  low: 'Low',
  in: 'In stock',
};

/** What the table says when a save is refused. The row goes back to what is saved. */
export function stockErrorMessage(
  code: InventoryErrorCode,
  name: string,
  reservedQty?: number,
): string {
  switch (code) {
    case 'below_reserved':
      return `${name}: ${belowReserved(reservedQty ?? 0)}`;
    case 'invalid_stock':
      return `${name}: use a whole number from 0 to ${count.format(MAX_STOCK)}.`;
    case 'product_not_found':
      return `${name} is no longer in the catalog.`;
    case 'not_admin':
      return 'Your account can no longer change stock. Sign in again as an admin.';
    case 'unknown':
      return `Could not save stock for ${name}. Check your connection and try again.`;
  }
}
