import { fetchCart, fetchProductsByIds, validateCoupon } from '@freshcart/api';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Product } from '@freshcart/types';

import { useCouponStore } from '../couponStore';
import { useGuestCart } from '../store';

import { CartScreen } from './CartScreen';

import { useAuthStore } from '@/features/auth/store';
import { useCheckoutDraft } from '@/features/checkout/draftStore';
import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const RIYA = '00000000-0000-4000-8000-000000000003';
let mockSignedIn = false;
jest.mock('@/features/auth/session', () => ({
  useSession: () =>
    mockSignedIn
      ? { status: 'signedIn', session: { user: { id: RIYA } } }
      : { status: 'signedOut' },
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchCart: jest.fn(),
  fetchProductsByIds: jest.fn(),
  validateCoupon: jest.fn(),
}));

const product = (n: number, name: string, priceCents: number): Product => ({
  id: `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`,
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name,
  slug: name.toLowerCase(),
  unit: 'each',
  priceCents,
  compareAtCents: null,
  imageUrl: null,
  available: 10,
});
const milk = product(1, 'Milk', 129);
const salmon = product(2, 'Salmon', 1999);

const products = jest.mocked(fetchProductsByIds);
const coupon = jest.mocked(validateCoupon);

function renderCart() {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <CartScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSignedIn = false;
  useCheckoutDraft.getState().clear();
  useToastStore.setState({ queue: [] });
  useCouponStore.getState().clear();
  useAuthStore.getState().reset();
  useGuestCart.getState().clear();
  useGuestCart.getState().setQty(milk.id, 2);
  useGuestCart.getState().setQty(salmon.id, 1);
  products.mockResolvedValue([milk, salmon]);
});

describe('CartScreen', () => {
  it('sends an empty cart back to shopping', async () => {
    useGuestCart.getState().clear();
    products.mockResolvedValue([]);
    await renderCart();
    expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Start shopping' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/');
  });

  it('shows lines, free-delivery progress and totals (US-13)', async () => {
    await renderCart();
    expect(await screen.findByText('Add $12.43 for free delivery')).toBeOnTheScreen();
    expect(screen.getByText('Subtotal (3 items)')).toBeOnTheScreen();
    expect(screen.getByText('$22.57')).toBeOnTheScreen();
    expect(screen.getByText('$2.99')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Checkout · $25.56' })).toBeOnTheScreen();
  });

  it('removes a line with Undo (US-12)', async () => {
    await renderCart();
    await fireEvent.press(await screen.findByRole('button', { name: 'Remove Milk from cart' }));
    await waitFor(() => expect(screen.queryByText('Milk')).not.toBeOnTheScreen());

    const toast = useToastStore.getState().queue[0];
    expect(toast?.message).toBe('Removed Milk');
    await waitFor(() => toast?.action?.onPress());
    expect(await screen.findByText('Milk')).toBeOnTheScreen();
    expect(useGuestCart.getState().lines).toContainEqual({ productId: milk.id, qty: 2 });
  });

  it('applies FRESH10 and shows the discount (US-14)', async () => {
    coupon.mockResolvedValue({ code: 'FRESH10', type: 'percent', value: 10, minOrderCents: 2000 });
    await renderCart();
    await fireEvent.changeText(await screen.findByLabelText('Coupon code'), 'fresh10');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('FRESH10 applied · −$2.25')).toBeOnTheScreen();
    expect(coupon).toHaveBeenCalledWith({}, 'FRESH10');
    expect(screen.getByText('Discount (FRESH10)')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Checkout · $23.31' })).toBeOnTheScreen();
  });

  it('explains an invalid code inline (US-14)', async () => {
    coupon.mockResolvedValue(null);
    await renderCart();
    await fireEvent.changeText(await screen.findByLabelText('Coupon code'), 'NOPE');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText("This code isn't valid or has expired")).toBeOnTheScreen();
    expect(useCouponStore.getState().code).toBeNull();
  });

  it('asks a guest to sign in at checkout, then carries on to checkout (US-A6)', async () => {
    await renderCart();
    await fireEvent.press(await screen.findByRole('button', { name: /^Checkout/ }));
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
    expect(mockRouter.push).not.toHaveBeenCalledWith('/checkout');
    expect(useAuthStore.getState().returnTo).toBe('/checkout');
  });

  it('blocks checkout while offline (US-34)', async () => {
    await renderCart();
    await screen.findByText('Milk');
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByRole('button', { name: 'Checkout needs a connection' })).toBeDisabled();
    await act(async () => onlineManager.setOnline(true));
    expect(screen.getByRole('button', { name: /^Checkout ·/ })).toBeEnabled();
  });
});

describe('CartScreen with a card order to pay (FC-26)', () => {
  it('leads back to checkout to finish paying', async () => {
    mockSignedIn = true;
    jest.mocked(fetchCart).mockResolvedValue([]);
    useCheckoutDraft.setState({
      draft: {
        userId: RIYA,
        savedAt: Date.now(),
        step: 'payment',
        addressId: null,
        slotId: null,
        slotDay: null,
        payMethod: 'card',
        requestId: '00000000-0000-4000-8000-0000000000c1',
        awaitingPayment: true,
      },
    });
    await renderCart();
    expect(await screen.findByText('Your order is waiting for payment')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Finish paying' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/checkout');
  });
});
