import { fetchProduct, qk } from '@freshcart/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Product, ProductDetail } from '@freshcart/types';

import { ProductDetailScreen } from './ProductDetailScreen';

import { useAuthStore } from '@/features/auth/store';
import { useToastStore } from '@/features/feedback/toastStore';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
let mockStatus = 'signedOut';
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Stack: { Screen: () => null },
}));
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  // The guest cart reads its products here; these tests start with an empty cart.
  fetchProductsByIds: jest.fn().mockResolvedValue([]),
  fetchProduct: jest.fn(),
}));

const ID = '00000000-0000-4000-8000-000000000001';
const avocado: ProductDetail = {
  id: ID,
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  priceCents: 149,
  compareAtCents: 199,
  imageUrl: null,
  available: 3,
  description: 'Ripe and ready to eat.',
  categoryName: 'Fruit & veg',
};
const fetchMock = jest.mocked(fetchProduct);
const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderDetail(
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }),
) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={client}>
        <ProductDetailScreen id={ID} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedOut';
  useToastStore.setState({ queue: [] });
  useAuthStore.getState().reset();
  fetchMock.mockResolvedValue(avocado);
});

describe('ProductDetailScreen (US-03)', () => {
  it('shows price, stock state and description', async () => {
    await renderDetail();
    expect(await screen.findByText('Ripe and ready to eat.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Avocado' })).toBeOnTheScreen();
    expect(screen.getByText('each · Fruit & veg')).toBeOnTheScreen();
    expect(screen.getByLabelText('Now $1.49, was $1.99')).toBeOnTheScreen();
    expect(screen.getByText('Only 3 left in stock')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add to cart · $1.49' })).toBeOnTheScreen();
  });

  it('shows a product from a list at once while the description loads', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const { description: _d, categoryName: _c, ...listed } = avocado;
    client.setQueryData<Product[]>(qk.deals(), [listed]);
    fetchMock.mockReturnValue(new Promise(() => undefined));

    await renderDetail(client);
    expect(screen.getByRole('header', { name: 'Avocado' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Loading description')).toBeOnTheScreen();
  });

  it('explains when the product is gone', async () => {
    fetchMock.mockResolvedValue(null);
    await renderDetail();
    expect(await screen.findByText('This product is no longer available')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to shopping' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/');
  });

  it('asks a guest to sign in before using the wishlist (US-A6)', async () => {
    await renderDetail();
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Avocado to wishlist' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
    expect(useAuthStore.getState().returnTo).toEqual({
      pathname: '/product/[id]',
      params: { id: ID },
    });
  });

  it('offers a retry when the product cannot load', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await renderDetail();
    expect(await screen.findByText("Couldn't load this product")).toBeOnTheScreen();
  });
});
