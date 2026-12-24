/**
 * Arranges and checks rows for the admin flows, as the service role on local Supabase, through
 * PostgREST. Each test makes its own order, so it can run again on the same database, and
 * removes it afterwards.
 */
import type { Tables, TablesInsert, TablesUpdate } from '@freshcart/types';

import { e2eEnv } from './env';

/** riya@freshcart.test in `supabase/seed.sql`. */
const RIYA = '00000000-0000-4000-8000-000000000003';
const HOUR = 60 * 60 * 1000;

async function rest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const key = e2eEnv.serviceRoleKey();
  const response = await fetch(`${e2eEnv.supabaseUrl()}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok)
    throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  return (await response.json()) as T;
}

async function one<T>(method: string, path: string, body?: unknown): Promise<T> {
  const [row] = await rest<T[]>(method, path, body);
  if (row === undefined) throw new Error(`${method} ${path}: no row`);
  return row;
}

export type TestOrder = { id: string; number: string; slotId: string };

/** A paid cash order of Riya's for tomorrow, as `place_order` would leave it once paid. */
export async function createPaidOrder(): Promise<TestOrder> {
  const address = await one<Pick<Tables<'addresses'>, 'id'>>(
    'GET',
    `addresses?select=id&user_id=eq.${RIYA}&is_default=eq.true`,
  );
  const product = await one<Pick<Tables<'products'>, 'id' | 'name' | 'unit' | 'price_cents'>>(
    'GET',
    'products?select=id,name,unit,price_cents&order=name&limit=1',
  );
  const start = Date.now() + 24 * HOUR;
  const slot = await one<Tables<'delivery_slots'>>('POST', 'delivery_slots', {
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(start + 2 * HOUR).toISOString(),
    capacity: 1,
    booked: 1,
  } satisfies TablesInsert<'delivery_slots'>);
  const total = product.price_cents * 2;
  const order = await one<Tables<'orders'>>('POST', 'orders', {
    number: `FC-E2E-${Date.now().toString(36).toUpperCase()}`,
    user_id: RIYA,
    address_id: address.id,
    slot_id: slot.id,
    pay_method: 'cash',
    status: 'paid',
    subtotal_cents: total,
    total_cents: total,
  } satisfies TablesInsert<'orders'>);
  await rest('POST', 'order_items', {
    order_id: order.id,
    product_id: product.id,
    name_snapshot: product.name,
    unit_snapshot: product.unit,
    unit_price_cents: product.price_cents,
    qty: 2,
  } satisfies TablesInsert<'order_items'>);
  await rest('POST', 'order_events', {
    order_id: order.id,
    status: 'paid',
  } satisfies TablesInsert<'order_events'>);
  return { id: order.id, number: order.number, slotId: slot.id };
}

/** The statuses in the order's timeline, oldest first: what the shopper's app shows. */
export async function eventsFor(orderId: string): Promise<string[]> {
  const rows = await rest<Pick<Tables<'order_events'>, 'status'>[]>(
    'GET',
    `order_events?select=status&order_id=eq.${orderId}&order=id`,
  );
  return rows.map((row) => row.status);
}

/** Removes the order (its items and events go with it) and its slot. */
export async function removeOrder(order: TestOrder): Promise<void> {
  await rest('DELETE', `orders?id=eq.${order.id}`);
  await rest('DELETE', `delivery_slots?id=eq.${order.slotId}`);
}

export type TestStock = { productId: string; name: string; stockQty: number };

/** A seeded product's stock, to change in a test and put back afterwards. */
export async function stockOf(slug: string): Promise<TestStock> {
  const product = await one<Pick<Tables<'products'>, 'id' | 'name'>>(
    'GET',
    `products?select=id,name&slug=eq.${slug}`,
  );
  const level = await one<Pick<Tables<'inventory'>, 'stock_qty'>>(
    'GET',
    `inventory?select=stock_qty&product_id=eq.${product.id}`,
  );
  return { productId: product.id, name: product.name, stockQty: level.stock_qty };
}

/** Puts a product's stock back as it was. */
export async function restoreStock(stock: TestStock): Promise<void> {
  await rest('PATCH', `inventory?product_id=eq.${stock.productId}`, {
    stock_qty: stock.stockQty,
  } satisfies TablesUpdate<'inventory'>);
}
