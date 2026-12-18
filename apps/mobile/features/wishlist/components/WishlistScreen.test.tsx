import { fetchFavorites, qk, removeFavorite, setCartQty, wishlistToCart } from '@freshcart/api';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import type { Favorite, Product } from '@freshcart/types';

import { WishlistScreen } from './WishlistScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
let mockStatus: 'signedIn' | 'signedOut' = 'signedIn';
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  get router() {
    return mockRouter;
  },
}));
jest.mock('@/features/auth/session', () => ({
  useSession: () =>
    mockStatus === 'signedIn'
      ? { status: 'signedIn', session: { user: { id: '00000000-0000-4000-8000-0000000000aa' } } }
      : { status: 'signedOut', session: null },
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchFavorites: jest.fn(),
  removeFavorite: jest.fn(),
  wishlistToCart: jest.fn(),
  setCartQty: jest.fn(),
  fetchCart: jest.fn().mockResolvedValue([]),
}));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const uuid = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const product = (n: number, name: string, o: Partial<Product> = {}): Product => ({
  id: uuid(n),
  categoryId: uuid(90),
  name,
  slug: name.toLowerCase(),
  unit: '1 kg',
  priceCents: 199,
  compareAtCents: null,
  imageUrl: null,
  available: 20,
  ...o,
});
const saved = (p: Product, savedPriceCents = p.priceCents): Favorite => ({
  product: p,
  savedPriceCents,
  createdAt: '2026-12-01T08:00:00.000Z',
});
const apples = product(1, 'Apples');
const avocado = product(2, 'Avocado', { priceCents: 150 });
const basil = product(3, 'Basil', { available: 0 });

const renderWishlist = (client = createTestQueryClient()) =>
  render(
    <QueryClientProvider client={client}>
      <WishlistScreen />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedIn';
  useToastStore.setState({ queue: [] });
  jest.mocked(fetchFavorites).mockResolvedValue([saved(avocado, 199), saved(apples), saved(basil)]);
});
afterEach(() => onlineManager.setOnline(true));

const lastToast = () => useToastStore.getState().queue.at(-1)?.message;

it('asks a guest to sign in, coming back here', async () => {
  mockStatus = 'signedOut';
  await renderWishlist();
  expect(screen.getByText('Sign in to see your wishlist')).toBeOnTheScreen();
  expect(fetchFavorites).not.toHaveBeenCalled();
});

it('says how to save products when there are none', async () => {
  jest.mocked(fetchFavorites).mockResolvedValue([]);
  await renderWishlist();
  expect(await screen.findByText('Nothing saved yet')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Start shopping' }));
  expect(mockRouter.navigate).toHaveBeenCalledWith('/');
});

it('marks a product cheaper than when saved, saying both prices (US-21)', async () => {
  await renderWishlist();
  expect(await screen.findByText('Price dropped')).toBeOnTheScreen();
  expect(screen.getAllByText('Price dropped')).toHaveLength(1);
  expect(screen.getByLabelText('Now $1.50, was $1.99')).toBeOnTheScreen();
});

it('opens a product', async () => {
  await renderWishlist();
  await fireEvent.press(await screen.findByRole('link', { name: 'Open Apples' }));
  expect(mockRouter.push).toHaveBeenCalledWith({
    pathname: '/product/[id]',
    params: { id: apples.id },
  });
});

it('removes a product at once with the filled heart (US-20)', async () => {
  jest.mocked(removeFavorite).mockResolvedValue(undefined);
  await renderWishlist();
  // The list read again after the write no longer has it.
  jest.mocked(fetchFavorites).mockResolvedValue([saved(avocado, 199), saved(basil)]);
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove Apples from wishlist' }));
  await waitFor(() => expect(screen.queryByText('Apples')).not.toBeOnTheScreen());
  expect(removeFavorite).toHaveBeenCalledWith({}, apples.id);
});

it('adds one product, and shows out of stock instead of Add', async () => {
  jest.mocked(setCartQty).mockResolvedValue(1);
  await renderWishlist();
  const addButtons = await screen.findAllByRole('button', { name: 'Add' });
  expect(addButtons).toHaveLength(2);
  const [addAvocado] = addButtons;
  expect(screen.getByText('Out of stock')).toBeOnTheScreen();
  if (addAvocado) await fireEvent.press(addAvocado);
  await waitFor(() => expect(setCartQty).toHaveBeenCalledWith({}, avocado.id, 1));
});

it('adds all to the cart in one request and says what went in', async () => {
  jest.mocked(wishlistToCart).mockResolvedValue({
    added: [
      { productId: avocado.id, qty: 1 },
      { productId: apples.id, qty: 1 },
    ],
    unavailable: [{ productId: basil.id, name: 'Basil' }],
  });
  await renderWishlist();
  const footer = await screen.findByRole('button', { name: 'Add all to cart' });
  await fireEvent.press(footer);
  await waitFor(() => expect(lastToast()).toBe('Added 2 items. Not available now: Basil'));
  expect(wishlistToCart).toHaveBeenCalledTimes(1);
});

it('reads the saved list offline, with Add all off (US-15)', async () => {
  const client = createTestQueryClient();
  client.setQueryData(qk.favorites(), [saved(apples)]);
  onlineManager.setOnline(false);
  await renderWishlist(client);
  expect(screen.getByText('Apples')).toBeOnTheScreen();
  const footer = await screen.findByRole('button', { name: 'Add all to cart needs a connection' });
  expect(footer).toBeDisabled();
  expect(within(footer).queryByText('Add all to cart')).not.toBeOnTheScreen();
});

it('says it cannot load when offline with nothing saved on the device', async () => {
  onlineManager.setOnline(false);
  await renderWishlist();
  expect(await screen.findByText("Couldn't load your wishlist")).toBeOnTheScreen();
});
