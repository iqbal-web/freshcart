import { fetchBuyAgain, fetchCategories, fetchDeals, fetchPopular } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { Category, Product } from '@freshcart/types';

import { HomeScreen } from './HomeScreen';

import { useGuestCart } from '@/features/cart/store';
import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
let mockStatus = 'signedOut';
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  // The guest cart reads its products here; these tests start with an empty cart.
  fetchProductsByIds: jest.fn().mockResolvedValue([]),
  fetchCategories: jest.fn(),
  fetchDeals: jest.fn(),
  fetchPopular: jest.fn(),
  fetchBuyAgain: jest.fn(),
  // Signed-in cards show their hearts from the wishlist; it is empty here.
  fetchFavorites: jest.fn().mockResolvedValue([]),
}));

const uuid = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const product = (n: number, name: string, overrides: Partial<Product> = {}): Product => ({
  id: uuid(n),
  categoryId: uuid(90),
  name,
  slug: name.toLowerCase(),
  unit: '1 kg',
  priceCents: 199,
  compareAtCents: null,
  imageUrl: null,
  available: 20,
  ...overrides,
});
const fruit: Category = {
  id: uuid(90),
  parentId: null,
  name: 'Fruit & veg',
  slug: 'fruit-and-veg',
  icon: null,
  sortOrder: 1,
};

const api = {
  categories: jest.mocked(fetchCategories),
  deals: jest.mocked(fetchDeals),
  popular: jest.mocked(fetchPopular),
  buyAgain: jest.mocked(fetchBuyAgain),
};

function renderHome() {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <HomeScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedOut';
  useToastStore.setState({ queue: [] });
  useGuestCart.getState().clear();
  api.categories.mockResolvedValue([fruit]);
  api.deals.mockResolvedValue([product(1, 'Bananas', { compareAtCents: 249 })]);
  api.popular.mockResolvedValue([product(2, 'Whole milk'), product(3, 'Sourdough')]);
  api.buyAgain.mockResolvedValue([product(4, 'Eggs')]);
});

describe('HomeScreen (US-01)', () => {
  it('shows a skeleton until the catalog arrives', async () => {
    await renderHome();
    expect(screen.getByRole('progressbar', { name: 'Loading groceries' })).toBeOnTheScreen();
    expect(await screen.findByRole('header', { name: 'Deals this week' })).toBeOnTheScreen();
    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
  });

  it('shows category chips, the deals rail and the popular grid', async () => {
    await renderHome();
    expect(await screen.findByRole('button', { name: 'Fruit & veg' })).toBeOnTheScreen();
    expect(screen.getByText('1 offer')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bananas, 1 kg, Now $1.99, was $2.49')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Popular near you' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Whole milk, 1 kg, $1.99')).toBeOnTheScreen();
  });

  it('hides Buy again from guests and never asks for their orders', async () => {
    await renderHome();
    await screen.findByRole('header', { name: 'Deals this week' });
    expect(screen.queryByRole('header', { name: 'Buy again' })).not.toBeOnTheScreen();
    expect(api.buyAgain).not.toHaveBeenCalled();
  });

  it('shows Buy again to a signed-in shopper with past orders', async () => {
    mockStatus = 'signedIn';
    await renderHome();
    expect(await screen.findByRole('header', { name: 'Buy again' })).toBeOnTheScreen();
    const rail = screen.getByLabelText('Buy again', { exact: true });
    expect(within(rail).getByLabelText('Eggs, 1 kg, $1.99')).toBeOnTheScreen();
  });

  it('opens search from the search entry and from a category chip', async () => {
    await renderHome();
    await fireEvent.press(screen.getByRole('search', { name: 'Search products' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/search');

    await fireEvent.press(await screen.findByRole('button', { name: 'Fruit & veg' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/search',
      params: { category: 'fruit-and-veg' },
    });
  });

  it('adds to the cart at once and shows a stepper (US-10)', async () => {
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Bananas to cart' }));
    expect(await screen.findByLabelText('1 Bananas in cart')).toBeOnTheScreen();
    expect(useGuestCart.getState().lines).toEqual([{ productId: uuid(1), qty: 1 }]);
  });

  it('offers a retry when the catalog cannot load', async () => {
    api.deals.mockRejectedValue(new Error('offline'));
    await renderHome();
    expect(await screen.findByText("Couldn't load groceries")).toBeOnTheScreen();

    api.deals.mockResolvedValue([product(1, 'Bananas', { compareAtCents: 249 })]);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('header', { name: 'Deals this week' })).toBeOnTheScreen();
  });
});
