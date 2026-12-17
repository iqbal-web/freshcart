import { fetchCategories, fetchProducts } from '@freshcart/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Category, Product } from '@freshcart/types';

import { SEARCH_DEBOUNCE_MS, SearchScreen } from './SearchScreen';

let mockParams: Record<string, string> = {};
const mockSetParams = jest.fn((next: Record<string, string>) => {
  mockParams = { ...mockParams, ...next };
});
jest.mock('expo-router', () => ({
  useRouter: () => ({ setParams: mockSetParams, navigate: jest.fn() }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: 'signedOut' }) }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  // The guest cart reads its products here; these tests start with an empty cart.
  fetchProductsByIds: jest.fn().mockResolvedValue([]),
  fetchCategories: jest.fn(),
  fetchProducts: jest.fn(),
}));

const uuid = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const product = (n: number, name: string): Product => ({
  id: uuid(n),
  categoryId: uuid(90),
  name,
  slug: name.toLowerCase(),
  unit: '1 L',
  priceCents: 129,
  compareAtCents: null,
  imageUrl: null,
  available: 20,
});
const category = (n: number, name: string, slug: string): Category => ({
  id: uuid(n),
  parentId: null,
  name,
  slug,
  icon: null,
  sortOrder: n,
});

const api = { categories: jest.mocked(fetchCategories), products: jest.mocked(fetchProducts) };

function renderSearch() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return render(
    <QueryClientProvider client={client}>
      <SearchScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  api.categories.mockResolvedValue([
    category(91, 'Fruit & veg', 'fruit-and-veg'),
    category(92, 'Bakery', 'bakery'),
  ]);
  api.products.mockResolvedValue({
    items: [product(1, 'Whole milk'), product(2, 'Oat drink')],
    nextCursor: null,
    total: 2,
  });
});

describe('SearchScreen (US-02)', () => {
  it('lists products with a result count', async () => {
    await renderSearch();
    expect(await screen.findByLabelText('Whole milk, 1 L, $1.29')).toBeOnTheScreen();
    expect(await screen.findByRole('button', { name: 'Bakery' })).toBeOnTheScreen();
    expect(screen.getByText('2 results')).toBeOnTheScreen();
    expect(api.products).toHaveBeenCalledWith(
      {},
      { q: '', category: 'all', sort: 'popular', cursor: 0 },
    );
  });

  it('searches only once typing pauses', async () => {
    jest.useFakeTimers();
    try {
      await renderSearch();
      const field = screen.getByRole('search', { name: 'Search products' });
      await fireEvent.changeText(field, 'mi');
      await act(() => jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
      await fireEvent.changeText(field, 'milk ');
      await act(() => jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
      expect(mockSetParams).not.toHaveBeenCalled();

      await act(() => jest.advanceTimersByTime(50));
      expect(mockSetParams).toHaveBeenCalledTimes(1);
      expect(mockSetParams).toHaveBeenCalledWith({ q: 'milk' });
    } finally {
      jest.useRealTimers();
    }
  });

  it('reads filters from the route and changes them through it', async () => {
    mockParams = { category: 'bakery', sort: 'price_desc' };
    await renderSearch();
    expect(await screen.findByRole('button', { name: 'Bakery', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Highest price', selected: true })).toBeOnTheScreen();
    expect(api.products).toHaveBeenCalledWith({}, expect.objectContaining({ category: 'bakery' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Lowest price' }));
    expect(mockSetParams).toHaveBeenCalledWith({ sort: 'price_asc' });
    await fireEvent.press(screen.getByRole('button', { name: 'All' }));
    expect(mockSetParams).toHaveBeenCalledWith({ category: 'all' });
  });

  it('suggests categories when nothing matches', async () => {
    mockParams = { q: 'durian' };
    api.products.mockResolvedValue({ items: [], nextCursor: null, total: 0 });
    await renderSearch();
    expect(await screen.findByText('No matches for “durian”')).toBeOnTheScreen();

    // Once categories load, Bakery is both a filter chip and a suggestion.
    const suggestions = await screen.findAllByRole('button', { name: 'Bakery' });
    expect(suggestions).toHaveLength(2);
    await fireEvent.press(suggestions[1] as (typeof suggestions)[number]);
    expect(mockSetParams).toHaveBeenCalledWith({ q: '', category: 'bakery' });
    // The cleared box settles without asking for another search.
    await act(() => new Promise((done) => setTimeout(done, SEARCH_DEBOUNCE_MS + 50)));
    expect(mockSetParams).toHaveBeenCalledTimes(1);
  });

  it('offers a retry when products cannot load', async () => {
    api.products.mockRejectedValue(new Error('offline'));
    await renderSearch();
    expect(await screen.findByText("Couldn't load products")).toBeOnTheScreen();
  });
});
