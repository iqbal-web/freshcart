import type { OrderEvent } from '@freshcart/types';

import { fakeQueryClient } from '../test/fakeQuery';

import { ORDER_EVENT_SELECT, TRACKED_ORDER_SELECT, type TrackedOrderRow } from './mappers';
import {
  fetchOrder,
  fetchOrderEvents,
  mergeOrderEvents,
  OrderError,
  subscribeOrderEvents,
} from './tracking';

import type { FreshCartClient } from './supabase';

const ORDER = '00000000-0000-4000-8000-0000000000d1';

const orderRow: TrackedOrderRow = {
  id: ORDER,
  number: 'FC-1042',
  status: 'paid',
  pay_method: 'cash',
  address_id: '00000000-0000-4000-8000-0000000000a1',
  slot_id: '00000000-0000-4000-8000-0000000000b1',
  coupon_code: null,
  subtotal_cents: 258,
  discount_cents: 0,
  delivery_fee_cents: 299,
  total_cents: 557,
  created_at: '2026-12-18T08:00:00+00:00',
  order_items: [
    {
      product_id: '00000000-0000-4000-8000-000000000001',
      name_snapshot: 'Milk',
      unit_snapshot: '1 l',
      unit_price_cents: 129,
      qty: 2,
    },
  ],
  slot: { starts_at: '2026-12-19T02:00:00+00:00', ends_at: '2026-12-19T04:00:00+00:00' },
  address: { label: 'Home', line1: '12 Market Street' },
};

const event = (id: number, status: OrderEvent['status'], createdAt: string): OrderEvent => ({
  id,
  orderId: ORDER,
  status,
  note: null,
  createdAt,
});
const row = (e: OrderEvent) => ({
  id: e.id,
  order_id: e.orderId,
  status: e.status,
  note: e.note,
  created_at: e.createdAt,
});

describe('fetchOrder (FC-27)', () => {
  it('reads one order with its lines, slot and address', async () => {
    const { client, calls } = fakeQueryClient({ data: orderRow, error: null });
    const order = await fetchOrder(client, ORDER);

    expect(calls).toEqual([
      ['from', 'orders'],
      ['select', TRACKED_ORDER_SELECT],
      ['eq', 'id', ORDER],
      ['maybeSingle'],
    ]);
    expect(order).toMatchObject({
      number: 'FC-1042',
      status: 'paid',
      totalCents: 557,
      items: [{ name: 'Milk', qty: 2 }],
      slot: { startsAt: '2026-12-19T02:00:00+00:00', endsAt: '2026-12-19T04:00:00+00:00' },
      address: { label: 'Home', line1: '12 Market Street' },
    });
  });

  it('is null for an order that does not exist or is not yours', async () => {
    const { client } = fakeQueryClient({ data: null, error: null });
    await expect(fetchOrder(client, ORDER)).resolves.toBeNull();
  });

  it('throws an OrderError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchOrder(client, ORDER)).rejects.toBeInstanceOf(OrderError);
  });
});

describe('fetchOrderEvents (FC-27)', () => {
  it('reads the order events oldest first', async () => {
    const placed = event(1, 'pending_payment', '2026-12-18T08:00:00+00:00');
    const { client, calls } = fakeQueryClient({ data: [row(placed)], error: null });
    await expect(fetchOrderEvents(client, ORDER)).resolves.toEqual([placed]);
    expect(calls).toEqual([
      ['from', 'order_events'],
      ['select', ORDER_EVENT_SELECT],
      ['eq', 'order_id', ORDER],
      ['order', 'created_at'],
      ['order', 'id'],
    ]);
  });

  it('throws an OrderError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchOrderEvents(client, ORDER)).rejects.toBeInstanceOf(OrderError);
  });
});

describe('mergeOrderEvents (docs/07: appends events and dedupes by id)', () => {
  const placed = event(1, 'pending_payment', '2026-12-18T08:00:00Z');
  const paid = event(2, 'paid', '2026-12-18T08:01:00Z');
  const picking = event(3, 'picking', '2026-12-18T08:30:00Z');

  it('adds new events in time order', () => {
    expect(mergeOrderEvents([placed], [picking, paid])).toEqual([placed, paid, picking]);
  });

  it('keeps each event once, however often it arrives', () => {
    expect(mergeOrderEvents([placed, paid], [paid, picking, picking])).toEqual([
      placed,
      paid,
      picking,
    ]);
  });

  it('orders events made in the same instant by id', () => {
    const same = event(4, 'out_for_delivery', picking.createdAt);
    expect(mergeOrderEvents([same], [picking])).toEqual([picking, same]);
  });
});

describe('subscribeOrderEvents (FC-27)', () => {
  function fakeRealtime() {
    let handler: (payload: { new: unknown }) => void = () => undefined;
    let statusHandler: (status: string) => void = () => undefined;
    type Channel = { on: jest.Mock; subscribe: jest.Mock };
    const channel: Channel = {
      on: jest.fn((_type: string, _filter: unknown, cb: typeof handler) => {
        handler = cb;
        return channel;
      }),
      subscribe: jest.fn((cb: typeof statusHandler) => {
        statusHandler = cb;
        return channel;
      }),
    };
    const removeChannel = jest.fn(() => Promise.resolve('ok'));
    const client = {
      channel: jest.fn(() => channel),
      removeChannel,
    } as unknown as FreshCartClient;
    return {
      client,
      channel,
      removeChannel,
      send: (payload: unknown) => handler({ new: payload }),
      status: (s: string) => statusHandler(s),
    };
  }

  it("listens to the order's new events on its own channel", () => {
    const rt = fakeRealtime();
    const onEvent = jest.fn();
    subscribeOrderEvents(rt.client, ORDER, { onEvent });

    expect(jest.mocked(rt.client.channel)).toHaveBeenCalledWith(`order:${ORDER}`);
    expect(rt.channel.on).toHaveBeenCalledWith(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'order_events', filter: `order_id=eq.${ORDER}` },
      expect.any(Function),
    );
    const picking = event(3, 'picking', '2026-12-18T08:30:00Z');
    rt.send(row(picking));
    expect(onEvent).toHaveBeenCalledWith(picking);
  });

  it('drops a row that does not parse', () => {
    const rt = fakeRealtime();
    const onEvent = jest.fn();
    subscribeOrderEvents(rt.client, ORDER, { onEvent });
    rt.send({ id: 'x', status: 'lost' });
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('says when it is connected, each time, so missed events can be read', () => {
    const rt = fakeRealtime();
    const onReady = jest.fn();
    subscribeOrderEvents(rt.client, ORDER, { onEvent: jest.fn(), onReady });
    rt.status('SUBSCRIBED');
    rt.status('CHANNEL_ERROR');
    rt.status('SUBSCRIBED');
    expect(onReady).toHaveBeenCalledTimes(2);
  });

  it('stops listening when asked', () => {
    const rt = fakeRealtime();
    const stop = subscribeOrderEvents(rt.client, ORDER, { onEvent: jest.fn() });
    stop();
    expect(rt.removeChannel).toHaveBeenCalledWith(rt.channel);
  });
});
