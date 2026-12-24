import { fakeQueryClient } from '../test/fakeQuery';

import { ORDERS_PAGE_SIZE, ReorderError, fetchOrders, reorder } from './history';
import { ORDER_SUMMARY_SELECT, type OrderSummaryRow } from './mappers';
import { OrderError } from './tracking';

const USER = '00000000-0000-4000-8000-000000000003';

const row = (n: number): OrderSummaryRow => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  number: `FC-${1000 + n}`,
  status: 'delivered',
  pay_method: 'cash',
  address_id: '00000000-0000-4000-8000-0000000000a1',
  slot_id: '00000000-0000-4000-8000-0000000000b1',
  coupon_code: null,
  subtotal_cents: 500,
  discount_cents: 0,
  delivery_fee_cents: 299,
  total_cents: 799,
  // Newer orders first: a lower n is newer.
  created_at: new Date(Date.UTC(2026, 11, 18) - n * 60_000).toISOString(),
  order_items: [{ qty: 2 }, { qty: 3 }],
});

describe('fetchOrders', () => {
  it("reads the user's newest orders first, with how many units each held", async () => {
    const { client, calls } = fakeQueryClient({ data: [row(1), row(2)], error: null });
    const page = await fetchOrders(client, USER, null);

    expect(calls).toEqual([
      ['from', 'orders'],
      ['select', ORDER_SUMMARY_SELECT],
      ['eq', 'user_id', USER],
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
      ['limit', ORDERS_PAGE_SIZE],
    ]);
    expect(page.orders.map((o) => [o.number, o.itemCount])).toEqual([
      ['FC-1001', 5],
      ['FC-1002', 5],
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it('continues after the cursor, and gives the next one while pages are full', async () => {
    const full = Array.from({ length: ORDERS_PAGE_SIZE }, (_, i) => row(i + 21));
    const { client, calls } = fakeQueryClient({ data: full, error: null });
    const page = await fetchOrders(client, USER, '2026-12-17T23:40:00.000Z');

    expect(calls.at(-1)).toEqual(['lt', 'created_at', '2026-12-17T23:40:00.000Z']);
    expect(page.nextCursor).toBe(full.at(-1)?.created_at);
  });

  it('throws an OrderError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchOrders(client, USER, null)).rejects.toBeInstanceOf(OrderError);
  });
});

describe('reorder', () => {
  const ORDER = '00000000-0000-4000-8000-0000000000d1';
  const MILK = '00000000-0000-4000-8000-000000000011';
  const GONE = '00000000-0000-4000-8000-000000000012';

  it('calls the reorder RPC and returns what was added and what was not', async () => {
    const result = {
      added: [{ productId: MILK, qty: 2 }],
      unavailable: [{ productId: GONE, name: 'Old name' }],
    };
    const { client, calls } = fakeQueryClient({ data: result, error: null });
    await expect(reorder(client, ORDER)).resolves.toEqual(result);
    expect(calls).toEqual([['rpc', 'reorder', { p_order: ORDER }]]);
  });

  it.each([
    ['order_not_found', 'order_not_found'],
    ['not_authenticated', 'not_authenticated'],
    ['permission denied for function reorder', 'unknown'],
  ])('maps "%s" to %s', async (message, code) => {
    const { client } = fakeQueryClient({ data: null, error: { message } });
    await expect(reorder(client, ORDER)).rejects.toMatchObject({ code });
  });

  it('refuses an answer of the wrong shape', async () => {
    const { client } = fakeQueryClient({ data: { added: 'all' }, error: null });
    await expect(reorder(client, ORDER)).rejects.toBeInstanceOf(ReorderError);
  });
});
