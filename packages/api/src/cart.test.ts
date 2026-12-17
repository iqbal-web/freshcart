import { fakeQueryClient } from '../test/fakeQuery';

import { CartError, fetchCart, setCartQty } from './cart';
import { CART_ITEM_SELECT, type ProductRow } from './mappers';

const productRow = (id: string): ProductRow => ({
  id,
  category_id: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  price_cents: 149,
  compare_at_cents: null,
  image_url: null,
  inventory: { stock_qty: 5, reserved_qty: 2 },
});
const A = '00000000-0000-4000-8000-000000000001';
const B = '00000000-0000-4000-8000-000000000002';

describe('fetchCart', () => {
  it('reads the cart lines oldest first and drops products no longer sold', async () => {
    const { client, calls } = fakeQueryClient({
      data: [
        { qty: 2, product: productRow(A) },
        { qty: 1, product: null },
      ],
      error: null,
    });
    const items = await fetchCart(client);

    expect(calls).toEqual([
      ['from', 'cart_items'],
      ['select', CART_ITEM_SELECT],
      ['order', 'added_at'],
    ]);
    expect(items).toEqual([{ qty: 2, product: expect.objectContaining({ id: A, available: 3 }) }]);
  });

  it('throws a CartError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchCart(client)).rejects.toBeInstanceOf(CartError);
  });
});

describe('setCartQty', () => {
  it('calls set_cart_qty and returns the stored quantity (US-11)', async () => {
    const { client, calls } = fakeQueryClient({ data: 3, error: null });
    await expect(setCartQty(client, B, 4)).resolves.toBe(3);
    expect(calls).toEqual([['rpc', 'set_cart_qty', { p_product: B, p_qty: 4 }]]);
  });

  it.each([
    ['not_authenticated', 'not_authenticated'],
    ['invalid_qty', 'invalid_qty'],
    ['permission denied for function set_cart_qty', 'unknown'],
  ])('maps "%s" to %s', async (message, code) => {
    const { client } = fakeQueryClient({ data: null, error: { message } });
    await expect(setCartQty(client, B, 1)).rejects.toMatchObject({ code });
  });
});
