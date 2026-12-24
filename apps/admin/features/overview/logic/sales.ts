/**
 * The Overview's pure logic (FC-38, US-62, ADR-052): the day's totals, the same totals for
 * yesterday up to this hour, and the words and labels the page shows.
 */
import { formatMoney } from '@freshcart/ui/format';

import type { HourSales, SalesByHour } from '@freshcart/types';

export type Totals = {
  orders: number;
  revenueCents: number;
  /** Null before the first order: there is nothing to average. */
  averageCents: number | null;
};

function sum(hours: readonly HourSales[], pick: (h: HourSales) => number): number {
  return hours.reduce((total, h) => total + pick(h), 0);
}

function totalsOf(orders: number, revenueCents: number): Totals {
  return {
    orders,
    revenueCents,
    averageCents: orders === 0 ? null : Math.round(revenueCents / orders),
  };
}

/** Today so far, and yesterday up to the end of the same hour: a fair comparison. */
export function dayTotals(sales: SalesByHour): { today: Totals; yesterdaySoFar: Totals } {
  const soFar = sales.hours.filter((h) => h.hour <= sales.currentHour);
  return {
    today: totalsOf(
      sum(sales.hours, (h) => h.orders),
      sum(sales.hours, (h) => h.revenueCents),
    ),
    yesterdaySoFar: totalsOf(
      sum(soFar, (h) => h.ordersYesterday),
      sum(soFar, (h) => h.revenueCentsYesterday),
    ),
  };
}

/** 9 → "09:00". */
export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/** 9 → "09:00–10:00"; the last hour ends at 24:00. */
export function hourRange(hour: number): string {
  return `${hourLabel(hour)}–${hourLabel(hour + 1)}`;
}

/** "2026-12-24" → "Thursday 24 December". The date is the store's, not the browser's. */
export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

export const formatCount = (n: number): string => new Intl.NumberFormat('en-US').format(n);

/** Axis ticks for money: $0, $50, $1.2K. Whole dollars; cents only in tooltips and the table. */
export function moneyTick(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1000) {
    const thousands = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
    return `$${thousands.format(dollars / 1000)}K`;
  }
  return `$${Math.round(dollars)}`;
}

export function compareLine(kind: 'revenue' | 'orders' | 'average', yesterday: Totals): string {
  let value: string;
  if (kind === 'revenue') value = formatMoney(yesterday.revenueCents);
  else if (kind === 'orders') value = formatCount(yesterday.orders);
  else value = yesterday.averageCents === null ? 'no orders' : formatMoney(yesterday.averageCents);
  return `Yesterday by this hour: ${value}`;
}
