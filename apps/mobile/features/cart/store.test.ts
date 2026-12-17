import { guestLinesWhenReady, useGuestCart } from './store';

jest.mock('@/lib/secureStorage');

beforeEach(() => useGuestCart.getState().clear());

describe('useGuestCart', () => {
  it('adds, updates and removes lines in order', () => {
    const { setQty } = useGuestCart.getState();
    setQty('a', 1);
    setQty('b', 2);
    setQty('a', 3);
    expect(useGuestCart.getState().lines).toEqual([
      { productId: 'a', qty: 3 },
      { productId: 'b', qty: 2 },
    ]);
    setQty('a', 0);
    expect(useGuestCart.getState().lines).toEqual([{ productId: 'b', qty: 2 }]);
  });

  it('hands out the lines once loaded from the device', async () => {
    useGuestCart.getState().setQty('a', 1);
    await expect(guestLinesWhenReady()).resolves.toEqual([{ productId: 'a', qty: 1 }]);
  });
});
