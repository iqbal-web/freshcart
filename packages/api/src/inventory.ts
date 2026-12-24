/**
 * The admin inventory table (FC-36, US-61, ADR-050): every product with its stock, and a stock
 * edit. Edits run as the signed-in admin under RLS ("admin update stock", migration 0004), and
 * never take stock below what placed orders have reserved.
 */
import { InventoryItem, StockEdit, StockLevel } from '@freshcart/types';
import { z } from 'zod';

import type { FreshCartClient } from './supabase';

export type InventoryErrorCode =
  /** Not a whole number from 0 to MAX_STOCK; nothing was sent. */
  | 'invalid_stock'
  /** Placed orders hold more than the new stock; `reservedQty` says how many. */
  | 'below_reserved'
  | 'product_not_found'
  /** RLS let nothing change: the account is no longer an admin. */
  | 'not_admin'
  | 'unknown';

export class InventoryError extends Error {
  constructor(
    readonly code: InventoryErrorCode,
    cause?: unknown,
    /** With `below_reserved`: the units placed orders hold now. */
    readonly reservedQty?: number,
  ) {
    super(`Inventory failed: ${code}`, { cause });
    this.name = 'InventoryError';
  }
}

export const INVENTORY_SELECT =
  'product_id, stock_qty, reserved_qty, updated_at, products!inner(name, unit, price_cents, is_active, categories!inner(name))';

const InventoryDbRow = z.object({
  product_id: z.string(),
  stock_qty: z.number(),
  reserved_qty: z.number(),
  updated_at: z.string(),
  products: z.object({
    name: z.string(),
    unit: z.string(),
    price_cents: z.number(),
    is_active: z.boolean(),
    categories: z.object({ name: z.string() }),
  }),
});

const LevelDbRow = z.object({
  stock_qty: z.number(),
  reserved_qty: z.number(),
  updated_at: z.string(),
});

function toLevel(row: z.infer<typeof LevelDbRow>): StockLevel {
  return StockLevel.parse({
    stockQty: row.stock_qty,
    reservedQty: row.reserved_qty,
    updatedAt: row.updated_at,
  });
}

/** Every product's stock, hidden products included (an admin's RLS sees them). */
export async function fetchInventory(client: FreshCartClient): Promise<InventoryItem[]> {
  const { data, error } = await client.from('inventory').select(INVENTORY_SELECT);
  if (error) throw new InventoryError('unknown', error);
  const parsed = z.array(InventoryDbRow).safeParse(data);
  if (!parsed.success) throw new InventoryError('unknown', parsed.error);
  try {
    return parsed.data.map((row) =>
      InventoryItem.parse({
        productId: row.product_id,
        name: row.products.name,
        unit: row.products.unit,
        category: row.products.categories.name,
        priceCents: row.products.price_cents,
        isActive: row.products.is_active,
        stockQty: row.stock_qty,
        reservedQty: row.reserved_qty,
        updatedAt: row.updated_at,
      }),
    );
  } catch (cause) {
    throw new InventoryError('unknown', cause);
  }
}

/**
 * Sets a product's stock. The update only applies while the new stock covers what is reserved,
 * checked in the same statement, so an order placed meanwhile cannot be left short. When nothing
 * changed, one read says why.
 */
export async function setStock(client: FreshCartClient, edit: StockEdit): Promise<StockLevel> {
  const checked = StockEdit.safeParse(edit);
  if (!checked.success) throw new InventoryError('invalid_stock', checked.error);
  const { productId, stockQty } = checked.data;

  const { data, error } = await client
    .from('inventory')
    .update({ stock_qty: stockQty, updated_at: new Date().toISOString() })
    .eq('product_id', productId)
    .lte('reserved_qty', stockQty)
    .select('stock_qty, reserved_qty, updated_at')
    .maybeSingle();
  if (error) throw new InventoryError('unknown', error);
  if (data) return toLevel(LevelDbRow.parse(data));

  const read = await client
    .from('inventory')
    .select('stock_qty, reserved_qty, updated_at')
    .eq('product_id', productId)
    .maybeSingle();
  if (read.error) throw new InventoryError('unknown', read.error);
  if (!read.data) throw new InventoryError('product_not_found');
  const now = LevelDbRow.parse(read.data);
  if (now.reserved_qty > stockQty) {
    throw new InventoryError('below_reserved', undefined, now.reserved_qty);
  }
  throw new InventoryError('not_admin');
}
