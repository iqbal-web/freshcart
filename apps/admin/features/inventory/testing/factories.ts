import type { InventoryItem } from '@freshcart/types';

let next = 1;

/** An inventory row for tests; each call gets its own product id unless given. */
export function makeInventoryItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  const n = next++;
  return {
    productId: `88888888-0000-4000-8000-${String(n).padStart(12, '0')}`,
    name: `Product ${n}`,
    unit: '1 kg',
    category: 'Fruit & veg',
    priceCents: 250,
    isActive: true,
    stockQty: 40,
    reservedQty: 0,
    updatedAt: '2026-12-18T08:00:00+00:00',
    ...overrides,
  };
}
