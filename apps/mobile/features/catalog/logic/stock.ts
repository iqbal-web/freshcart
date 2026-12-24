import { isLowStock } from '@freshcart/ui';

import type { ColorToken } from '@freshcart/ui';

import i18n from '@/lib/i18n';

export type StockStatus = { kind: 'out' | 'low' | 'in'; label: string; color: ColorToken };

/** Stock line on the detail screen (US-03): "Only N left" at or under the low-stock threshold. */
export function stockStatus(available: number): StockStatus {
  const { t } = i18n;
  if (available <= 0) return { kind: 'out', label: t('common.outOfStock'), color: 'danger' };
  if (isLowStock(available)) {
    const label = t('product.lowStockDetail', { count: available });
    return { kind: 'low', label, color: 'warning' };
  }
  return { kind: 'in', label: t('product.inStock'), color: 'brand' };
}
