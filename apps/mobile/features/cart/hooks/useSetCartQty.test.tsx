import { setCartQty } from '@freshcart/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { CartItem, Product } from '@freshcart/types';

import { useGuestCart } from '../store';

import { cartKey } from './useCart';
import { useSetCartQty } from './useSetCartQty';

import type { ReactNode } from 'react';

import { useToastStore } from '@/features/feedback/toastStore';

let mockStatus = 'signedIn';
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  setCartQty: jest.fn(),
  fetchCart: jest.fn(() => new Promise(() => undefined)),
}));

const rpc = jest.mocked(setCartQty);
const avocado: Product = {
  id: '00000000-0000-4000-8000-000000000001',
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  priceCents: 149,
  compareAtCents: null,
  imageUrl: null,
  available: 10,
};

function setup(status: 'signedIn' | 'signedOut', items: CartItem[] = []) {
  mockStatus = status;
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  const key = cartKey(status);
  client.setQueryData(key, items);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, key, wrapper };
}

const qtyIn = (client: QueryClient, key: readonly unknown[]) =>
  client.getQueryData<CartItem[]>(key)?.find((i) => i.product.id === avocado.id)?.qty ?? 0;

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ queue: [] });
  useGuestCart.getState().clear();
});

describe('useSetCartQty, signed in', () => {
  it('shows the new quantity before the server answers (US-10)', async () => {
    let answer: (qty: number) => void = () => undefined;
    rpc.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { client, key, wrapper } = setup('signedIn');
    const { result } = await renderHook(() => useSetCartQty(), { wrapper });

    await act(() => result.current.mutate({ product: avocado, qty: 2 }));
    await waitFor(() => expect(qtyIn(client, key)).toBe(2));
    expect(rpc).toHaveBeenCalledWith({}, avocado.id, 2);

    await act(async () => answer(2));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useToastStore.getState().queue).toEqual([]);
  });

  it('rolls back to the stock left and says why (US-11)', async () => {
    rpc.mockResolvedValue(3);
    const { client, key, wrapper } = setup('signedIn');
    const { result } = await renderHook(() => useSetCartQty(), { wrapper });

    await act(() => result.current.mutate({ product: avocado, qty: 4 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qtyIn(client, key)).toBe(3);
    expect(useToastStore.getState().queue[0]?.message).toBe(
      "Only 3 Avocado left, so we've updated your cart",
    );
  });

  it('restores the cart when the write fails', async () => {
    rpc.mockRejectedValue(new Error('offline'));
    const { client, key, wrapper } = setup('signedIn', [{ product: avocado, qty: 1 }]);
    const { result } = await renderHook(() => useSetCartQty(), { wrapper });

    await act(() => result.current.mutate({ product: avocado, qty: 2 }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qtyIn(client, key)).toBe(1);
    expect(useToastStore.getState().queue[0]?.message).toMatch(/Couldn't update your cart/);
  });
});

describe('useSetCartQty, guest (US-A6)', () => {
  it('keeps the line on the device, capped at the stock it knows, without calling the server', async () => {
    const { client, key, wrapper } = setup('signedOut');
    const { result } = await renderHook(() => useSetCartQty(), { wrapper });

    await act(() => result.current.mutate({ product: { ...avocado, available: 2 }, qty: 3 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(rpc).not.toHaveBeenCalled();
    expect(useGuestCart.getState().lines).toEqual([{ productId: avocado.id, qty: 2 }]);
    expect(qtyIn(client, key)).toBe(2);
    expect(useToastStore.getState().queue[0]?.message).toBe(
      "Only 2 Avocado left, so we've updated your cart",
    );
  });
});
