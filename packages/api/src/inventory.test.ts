import { fakeQueryClient } from '../test/fakeQuery';

import { fetchInventory, INVENTORY_SELECT, InventoryError, setStock } from './inventory';

const PRODUCT = '99999999-0000-4000-8000-000000000001';
const AT = '2026-12-18T08:12:30.123456+00:00';

const dbRow = {
  product_id: PRODUCT,
  stock_qty: 40,
  reserved_qty: 3,
  updated_at: AT,
  products: {
    name: 'Organic whole milk',
    unit: '1 l',
    price_cents: 349,
    is_active: false,
    categories: { name: 'Dairy & eggs' },
  },
};

describe('fetchInventory', () => {
  it('reads every product with its stock and category in one call', async () => {
    const { client, calls } = fakeQueryClient({ data: [dbRow], error: null });
    await expect(fetchInventory(client)).resolves.toEqual([
      {
        productId: PRODUCT,
        name: 'Organic whole milk',
        unit: '1 l',
        category: 'Dairy & eggs',
        priceCents: 349,
        isActive: false,
        stockQty: 40,
        reservedQty: 3,
        updatedAt: AT,
      },
    ]);
    expect(calls).toEqual([
      ['from', 'inventory'],
      ['select', INVENTORY_SELECT],
    ]);
  });

  it('fails on a database error or a row of the wrong shape', async () => {
    const failed = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchInventory(failed.client)).rejects.toMatchObject({ code: 'unknown' });
    const odd = fakeQueryClient({ data: [{ ...dbRow, stock_qty: -2 }], error: null });
    await expect(fetchInventory(odd.client)).rejects.toBeInstanceOf(InventoryError);
  });
});

describe('setStock', () => {
  const saved = { stock_qty: 12, reserved_qty: 3, updated_at: AT };

  it('saves the stock only while it covers what is reserved', async () => {
    const { client, calls } = fakeQueryClient({ data: saved, error: null });
    await expect(setStock(client, { productId: PRODUCT, stockQty: 12 })).resolves.toEqual({
      stockQty: 12,
      reservedQty: 3,
      updatedAt: AT,
    });
    expect(calls[0]).toEqual(['from', 'inventory']);
    expect(calls[1]?.[0]).toBe('update');
    expect(calls[1]?.[1]).toMatchObject({ stock_qty: 12 });
    expect(calls.slice(2)).toEqual([
      ['eq', 'product_id', PRODUCT],
      ['lte', 'reserved_qty', 12],
      ['select', 'stock_qty, reserved_qty, updated_at'],
      ['maybeSingle'],
    ]);
  });

  it.each([-1, 2.5, 100_000])('sends nothing for %s', async (stockQty) => {
    const { client, calls } = fakeQueryClient({ data: saved, error: null });
    await expect(setStock(client, { productId: PRODUCT, stockQty })).rejects.toMatchObject({
      code: 'invalid_stock',
    });
    expect(calls).toEqual([]);
  });

  it('says how many are reserved when the stock would not cover them', async () => {
    const { client } = fakeQueryClient(
      { data: null, error: null },
      { data: { stock_qty: 40, reserved_qty: 5, updated_at: AT }, error: null },
    );
    await expect(setStock(client, { productId: PRODUCT, stockQty: 4 })).rejects.toMatchObject({
      code: 'below_reserved',
      reservedQty: 5,
    });
  });

  it('tells a missing product from an account that can no longer edit', async () => {
    const gone = fakeQueryClient({ data: null, error: null }, { data: null, error: null });
    await expect(setStock(gone.client, { productId: PRODUCT, stockQty: 4 })).rejects.toMatchObject({
      code: 'product_not_found',
    });
    const refused = fakeQueryClient(
      { data: null, error: null },
      { data: { stock_qty: 40, reserved_qty: 0, updated_at: AT }, error: null },
    );
    await expect(
      setStock(refused.client, { productId: PRODUCT, stockQty: 4 }),
    ).rejects.toMatchObject({ code: 'not_admin' });
  });

  it('treats a database error as unknown', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(setStock(client, { productId: PRODUCT, stockQty: 4 })).rejects.toMatchObject({
      code: 'unknown',
    });
  });
});
