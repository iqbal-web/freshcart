import { isLowStock } from '@freshcart/ui';

import type { ColorToken } from '@freshcart/ui';

export type StockStatus = { kind: 'out' | 'low' | 'in'; label: string; color: ColorToken };

/** Stock line on the detail screen (US-03): "Only N left" at or under the low-stock threshold. */
export function stockStatus(available: number): StockStatus {
  if (available <= 0) return { kind: 'out', label: 'Out of stock', color: 'danger' };
  if (isLowStock(available)) {
    return { kind: 'low', label: `Only ${available} left in stock`, color: 'warning' };
  }
  return { kind: 'in', label: 'In stock', color: 'brand' };
}
