import { addFavorite, qk, removeFavorite } from '@freshcart/api';
import {
  dehydrate,
  hydrate,
  onlineManager,
  type QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { Favorite, Product } from '@freshcart/types';

import {
  registerWishlistMutationDefaults,
  useFavouriteHeart,
  useToggleFavorite,
  withFavorite,
} from './useToggleFavorite';

import type { ReactNode } from 'react';

import { useAuthStore } from '@/features/auth/store';
import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const USER = '00000000-0000-4000-8000-0000000000aa';
let mockStatus: 'signedIn' | 'signedOut' = 'signedIn';
jest.mock('@/features/auth/session', () => ({
  useSession: () =>
    mockStatus === 'signedIn'
      ? { status: 'signedIn', session: { user: { id: '00000000-0000-4000-8000-0000000000aa' } } }
      : { status: 'signedOut', session: null },
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  addFavorite: jest.fn(),
  removeFavorite: jest.fn(),
  fetchFavorites: jest.fn(() => new Promise(() => undefined)),
}));

const add = jest.mocked(addFavorite);
const remove = jest.mocked(removeFavorite);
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
const savedAvocado: Favorite = {
  product: avocado,
  savedPriceCents: 199,
  createdAt: '2026-12-01T08:00:00.000Z',
};

function setup(favorites: Favorite[] = []) {
  const client = createTestQueryClient();
  client.setQueryData(qk.favorites(), favorites);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

const savedIds = (client: QueryClient) =>
  client.getQueryData<Favorite[]>(qk.favorites())?.map((f) => f.product.id) ?? [];

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedIn';
  useToastStore.setState({ queue: [] });
});
afterEach(() => onlineManager.setOnline(true));

describe('withFavorite', () => {
  const now = new Date('2026-12-18T09:00:00.000Z');

  it('adds a product at the top, at its price now', () => {
    expect(withFavorite([], avocado, true, now)).toEqual([
      { product: avocado, savedPriceCents: 149, createdAt: '2026-12-18T09:00:00.000Z' },
    ]);
  });

  it('keeps the first saved price when saved again', () => {
    expect(withFavorite([savedAvocado], avocado, true, now)).toEqual([savedAvocado]);
  });

  it('removes a product', () => {
    expect(withFavorite([savedAvocado], avocado, false, now)).toEqual([]);
  });
});

describe('useToggleFavorite', () => {
  it('fills the heart before the server answers (US-20)', async () => {
    let answer: () => void = () => undefined;
    add.mockReturnValue(new Promise((resolve) => (answer = () => resolve())));
    const { client, wrapper } = setup();
    const { result } = await renderHook(() => useToggleFavorite(), { wrapper });

    await act(() => result.current.mutate({ userId: USER, product: avocado, save: true }));
    await waitFor(() => expect(savedIds(client)).toEqual([avocado.id]));
    expect(add).toHaveBeenCalledWith({}, USER, avocado);

    await act(async () => answer());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('puts the heart back and says so when the write fails', async () => {
    remove.mockRejectedValue(new Error('boom'));
    const { client, wrapper } = setup([savedAvocado]);
    const { result } = await renderHook(() => useToggleFavorite(), { wrapper });

    await act(() => result.current.mutate({ userId: USER, product: avocado, save: false }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(savedIds(client)).toEqual([avocado.id]);
    expect(useToastStore.getState().queue[0]?.message).toBe(
      "Couldn't update your wishlist. Try again.",
    );
  });

  it('queues a change offline and replays it after a restart (US-15)', async () => {
    add.mockResolvedValue(undefined);
    onlineManager.setOnline(false);
    const { client, wrapper } = setup();
    registerWishlistMutationDefaults(client);
    const { result } = await renderHook(() => useToggleFavorite(), { wrapper });
    await act(() => result.current.mutate({ userId: USER, product: avocado, save: true }));
    await waitFor(() => expect(result.current.isPaused).toBe(true));
    expect(savedIds(client)).toEqual([avocado.id]);
    expect(add).not.toHaveBeenCalled();

    // What the persister saves, restored into a fresh client as on the next launch.
    const saved = JSON.parse(JSON.stringify(dehydrate(client))) as ReturnType<typeof dehydrate>;
    const relaunched = createTestQueryClient();
    registerWishlistMutationDefaults(relaunched);
    hydrate(relaunched, saved);
    onlineManager.setOnline(true);
    await act(() => relaunched.resumePausedMutations());

    expect(add).toHaveBeenCalledWith({}, USER, avocado);
  });
});

describe('useFavouriteHeart', () => {
  it('toggles a saved product off', async () => {
    remove.mockResolvedValue(undefined);
    const { client, wrapper } = setup([savedAvocado]);
    const { result } = await renderHook(() => useFavouriteHeart(avocado), { wrapper });
    expect(result.current.isFavourite).toBe(true);

    await act(async () => result.current.toggle());
    await waitFor(() => expect(remove).toHaveBeenCalledWith({}, avocado.id));
    expect(savedIds(client)).toEqual([]);
  });

  it('sends a guest to sign in, coming back to the product (US-A6)', async () => {
    mockStatus = 'signedOut';
    const { wrapper } = setup();
    const { result } = await renderHook(() => useFavouriteHeart(avocado), { wrapper });
    expect(result.current.isFavourite).toBe(false);

    await act(async () => result.current.toggle());
    expect(mockPush).toHaveBeenCalledWith('/sign-in');
    expect(useAuthStore.getState().returnTo).toEqual({
      pathname: '/product/[id]',
      params: { id: avocado.id },
    });
    expect(add).not.toHaveBeenCalled();
  });
});
