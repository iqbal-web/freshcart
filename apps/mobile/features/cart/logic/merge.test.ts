import { fetchCart, setCartQty } from '@freshcart/api';

import type { CartItem } from '@freshcart/types';

import { mergeGuestCart } from './merge';

jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchCart: jest.fn(),
  setCartQty: jest.fn(),
}));

const client = {} as Parameters<typeof mergeGuestCart>[0];
const read = jest.mocked(fetchCart);
const write = jest.mocked(setCartQty);
const account = (id: string, qty: number) => ({ product: { id }, qty }) as unknown as CartItem;

beforeEach(() => jest.clearAllMocks());

describe('mergeGuestCart (US-A6)', () => {
  it('adds each guest line to the account line and reports it merged', async () => {
    read.mockResolvedValue([account('milk', 2)]);
    write.mockResolvedValue(1);
    const merged: string[] = [];

    await mergeGuestCart(
      client,
      [
        { productId: 'milk', qty: 1 },
        { productId: 'eggs', qty: 3 },
      ],
      (id) => merged.push(id),
    );

    expect(write.mock.calls).toEqual([
      [client, 'milk', 3],
      [client, 'eggs', 3],
    ]);
    expect(merged).toEqual(['milk', 'eggs']);
  });

  it('stops at a failed write, keeping the rest for a retry', async () => {
    read.mockResolvedValue([]);
    write.mockResolvedValueOnce(1).mockRejectedValueOnce(new Error('offline'));
    const merged: string[] = [];

    await expect(
      mergeGuestCart(
        client,
        [
          { productId: 'milk', qty: 1 },
          { productId: 'eggs', qty: 1 },
        ],
        (id) => merged.push(id),
      ),
    ).rejects.toThrow('offline');
    expect(merged).toEqual(['milk']);
  });

  it('does nothing for an empty guest cart', async () => {
    await mergeGuestCart(client, [], () => undefined);
    expect(read).not.toHaveBeenCalled();
  });
});
