'use client';

import { useId } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { HourSales } from '@freshcart/types';

import { useChartColors } from '../hooks/useChartColors';
import { hourLabel, hourRange } from '../logic/sales';

/** Plot height in px: tall enough for 24 bars to read, short enough for two charts on a screen. */
const CHART_HEIGHT = 256;

export type SalesMeasure = {
  /** e.g. "Revenue by hour". */
  title: string;
  today: (h: HourSales) => number;
  yesterday: (h: HourSales) => number;
  /** A value in the tooltip, in full. */
  format: (value: number) => string;
  /** An axis tick, short. */
  tick: (value: number) => string;
};

/**
 * One measure through the store's day (FC-38, US-62, ADR-052): today as bars in the brand
 * colour, yesterday as a line with dots in the muted ink. The mark type, the legend and the
 * tooltip all tell the two apart, so colour is never the only cue. One axis per chart: orders
 * and revenue are two charts, never two scales on one.
 */
export function SalesChart({ hours, measure }: { hours: HourSales[]; measure: SalesMeasure }) {
  const color = useChartColors();
  const titleId = useId();
  const data = hours.map((h) => ({
    hour: h.hour,
    today: measure.today(h),
    yesterday: measure.yesterday(h),
  }));

  return (
    <figure
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4"
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-3">
        <span id={titleId} className="text-label text-ink">
          {measure.title}
        </span>
        <span className="flex items-center gap-4 text-caption text-ink">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="h-3 w-2 rounded-sm bg-brand" />
            Today
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="relative flex h-3 w-5 items-center">
              <span className="h-px w-full bg-ink-muted" />
              <span className="absolute left-1/2 size-2 -translate-x-1/2 rounded-full bg-ink-muted" />
            </span>
            Yesterday
          </span>
        </span>
      </figcaption>
      <div>
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={color.grid} strokeWidth={1} />
            <XAxis
              dataKey="hour"
              tickFormatter={(hour: number) => hourLabel(hour)}
              interval={2}
              tick={{ fill: color.tick, fontSize: 12 }}
              stroke={color.grid}
              tickLine={false}
            />
            <YAxis
              tickFormatter={measure.tick}
              allowDecimals={false}
              tick={{ fill: color.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip
              cursor={{ fill: color.grid, opacity: 0.5 }}
              content={({ active, label }) => {
                const hour = typeof label === 'number' ? label : Number(label);
                const point = data.find((d) => d.hour === hour);
                if (!active || !point) return null;
                return (
                  <div className="rounded-md border border-line bg-surface p-2 text-caption text-ink shadow-sm">
                    <p className="text-label">{hourRange(point.hour)}</p>
                    <p>Today: {measure.format(point.today)}</p>
                    <p>Yesterday: {measure.format(point.yesterday)}</p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="today"
              name="Today"
              fill={color.today}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Line
              dataKey="yesterday"
              name="Yesterday"
              type="linear"
              stroke={color.yesterday}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={{ r: 4, fill: color.yesterday, stroke: color.surface, strokeWidth: 2 }}
              activeDot={{ r: 5, fill: color.yesterday, stroke: color.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
