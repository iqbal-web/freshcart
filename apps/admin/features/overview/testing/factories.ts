import type { HourSales, SalesByHour } from '@freshcart/types';

/** A day of sales for tests: quiet hours, with `busy` filled in by hour. */
export function makeSales(
  busy: Partial<Record<number, Partial<HourSales>>> = {},
  currentHour = 12,
): SalesByHour {
  return {
    day: '2026-12-24',
    currentHour,
    hours: Array.from({ length: 24 }, (_, hour) => ({
      hour,
      orders: 0,
      revenueCents: 0,
      ordersYesterday: 0,
      revenueCentsYesterday: 0,
      ...busy[hour],
    })),
  };
}
