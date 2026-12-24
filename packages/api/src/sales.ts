/**
 * Today's sales by hour for the admin Overview (FC-38, US-62, migration 0020, ADR-052): orders
 * and revenue per store-clock hour, today and yesterday, in one call. Admin only.
 */
import { SalesByHour } from '@freshcart/types';

import type { FreshCartClient } from './supabase';

export type SalesErrorCode = 'not_admin' | 'unknown';

export class SalesError extends Error {
  constructor(
    readonly code: SalesErrorCode,
    cause?: unknown,
  ) {
    super(`Sales failed: ${code}`, { cause });
    this.name = 'SalesError';
  }
}

export async function fetchSalesByHour(client: FreshCartClient): Promise<SalesByHour> {
  const { data, error } = await client.rpc('sales_by_hour');
  if (error) throw new SalesError(error.message === 'not_admin' ? 'not_admin' : 'unknown', error);
  const parsed = SalesByHour.safeParse(data);
  if (!parsed.success) throw new SalesError('unknown', parsed.error);
  return parsed.data;
}
