'use client';

import { formatMoney } from '@freshcart/ui/format';

import type { SalesByHour } from '@freshcart/types';

import { useSalesToday } from '../hooks/useSalesToday';
import {
  compareLine,
  dayLabel,
  dayTotals,
  formatCount,
  hourRange,
  moneyTick,
  type Totals,
} from '../logic/sales';

import { SalesChart, type SalesMeasure } from './SalesChart';

const REVENUE: SalesMeasure = {
  title: 'Revenue by hour',
  today: (h) => h.revenueCents,
  yesterday: (h) => h.revenueCentsYesterday,
  format: formatMoney,
  tick: moneyTick,
};

const ORDERS: SalesMeasure = {
  title: 'Orders by hour',
  today: (h) => h.orders,
  yesterday: (h) => h.ordersYesterday,
  format: formatCount,
  tick: formatCount,
};

const cell = 'border-b border-line px-3 py-2 text-right tabular-nums';

/**
 * The admin Overview (FC-38, US-62, ADR-052): today's revenue, orders and average order on the
 * store clock, each beside yesterday up to the same hour, then revenue and orders by hour as
 * charts, and the same numbers as a table.
 */
export function Overview({ initialSales }: { initialSales: SalesByHour }) {
  const { data: sales } = useSalesToday(initialSales);
  const { today, yesterdaySoFar } = dayTotals(sales);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title text-ink">Overview</h1>
        <p className="text-body text-ink-muted">
          {dayLabel(sales.day)}, store time (Dhaka). Paid orders, cancelled ones left out. Updates
          every minute.
        </p>
      </div>

      <dl className="grid gap-4 md:grid-cols-3">
        <Stat
          label="Revenue today"
          value={formatMoney(today.revenueCents)}
          compare={compareLine('revenue', yesterdaySoFar)}
        />
        <Stat
          label="Orders today"
          value={formatCount(today.orders)}
          compare={compareLine('orders', yesterdaySoFar)}
        />
        <Stat
          label="Average order"
          value={averageText(today)}
          compare={compareLine('average', yesterdaySoFar)}
        />
      </dl>

      <div className="grid gap-4 xl:grid-cols-2">
        <SalesChart hours={sales.hours} measure={REVENUE} />
        <SalesChart hours={sales.hours} measure={ORDERS} />
      </div>

      <details className="rounded-lg border border-line bg-surface">
        <summary className="flex min-h-touch cursor-pointer items-center px-4 text-label text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
          Show the numbers as a table
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-body text-ink">
            <caption className="sr-only">Orders and revenue by hour, today and yesterday</caption>
            <thead className="bg-surface-soft text-label">
              <tr>
                <th scope="col" className="border-b border-line px-3 py-2 text-left">
                  Hour
                </th>
                <th scope="col" className={cell}>
                  Orders today
                </th>
                <th scope="col" className={cell}>
                  Revenue today
                </th>
                <th scope="col" className={cell}>
                  Orders yesterday
                </th>
                <th scope="col" className={cell}>
                  Revenue yesterday
                </th>
              </tr>
            </thead>
            <tbody>
              {sales.hours.map((h) => (
                <tr key={h.hour}>
                  <th scope="row" className="border-b border-line px-3 py-2 text-left font-normal">
                    {hourRange(h.hour)}
                  </th>
                  <td className={cell}>{formatCount(h.orders)}</td>
                  <td className={cell}>{formatMoney(h.revenueCents)}</td>
                  <td className={`${cell} text-ink-muted`}>{formatCount(h.ordersYesterday)}</td>
                  <td className={`${cell} text-ink-muted`}>
                    {formatMoney(h.revenueCentsYesterday)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function averageText(totals: Totals): string {
  return totals.averageCents === null ? 'No orders yet' : formatMoney(totals.averageCents);
}

function Stat({ label, value, compare }: { label: string; value: string; compare: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4">
      <dt className="text-label text-ink-muted">{label}</dt>
      <dd className="text-title tabular-nums text-ink">{value}</dd>
      <dd className="text-caption text-ink-muted">{compare}</dd>
    </div>
  );
}
