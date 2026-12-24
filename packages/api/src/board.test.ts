import { fakeQueryClient } from '../test/fakeQuery';

import { BoardError, fetchOrderBoard, moveOrder } from './board';

const ORDER = '99999999-0000-4000-8000-000000000001';

const card = {
  id: ORDER,
  number: 'FC-1043',
  status: 'picking',
  customerName: 'Ayesha Rahman',
  itemCount: 3,
  totalCents: 1500,
  payMethod: 'cash',
  slotStartsAt: '2026-12-18T10:00:00+00:00',
  slotEndsAt: '2026-12-18T11:00:00+00:00',
  createdAt: '2026-12-18T08:12:30.123456+00:00',
  movedAt: '2026-12-18T08:40:00+00:00',
};

describe('fetchOrderBoard', () => {
  it('reads every card in one call', async () => {
    const { client, calls } = fakeQueryClient({ data: [card], error: null });
    await expect(fetchOrderBoard(client)).resolves.toEqual([card]);
    expect(calls).toEqual([['rpc', 'order_board', undefined]]);
  });

  it('says when the caller is not an admin', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'not_admin' } });
    await expect(fetchOrderBoard(client)).rejects.toMatchObject({ code: 'not_admin' });
  });

  it('rejects an answer of the wrong shape', async () => {
    const { client } = fakeQueryClient({ data: [{ ...card, status: 'cancelled' }], error: null });
    await expect(fetchOrderBoard(client)).rejects.toMatchObject({ code: 'unknown' });
  });
});

describe('moveOrder', () => {
  it('moves an order one step forward', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await moveOrder(client, { orderId: ORDER, from: 'paid', to: 'picking' });
    expect(calls).toEqual([
      ['rpc', 'move_order', { p_order: ORDER, p_from: 'paid', p_to: 'picking' }],
    ]);
  });

  it('does not call the database for a skipped step', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await expect(
      moveOrder(client, { orderId: ORDER, from: 'paid', to: 'delivered' }),
    ).rejects.toMatchObject({ code: 'invalid_transition' });
    expect(calls).toEqual([]);
  });

  it.each(['stale_status', 'order_not_found', 'not_admin'] as const)(
    'names the %s refusal',
    async (code) => {
      const { client } = fakeQueryClient({ data: null, error: { message: code } });
      const move = moveOrder(client, { orderId: ORDER, from: 'paid', to: 'picking' });
      await expect(move).rejects.toBeInstanceOf(BoardError);
      await expect(move).rejects.toMatchObject({ code });
    },
  );

  it('treats any other failure as unknown', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(
      moveOrder(client, { orderId: ORDER, from: 'picking', to: 'out_for_delivery' }),
    ).rejects.toMatchObject({ code: 'unknown' });
  });
});
