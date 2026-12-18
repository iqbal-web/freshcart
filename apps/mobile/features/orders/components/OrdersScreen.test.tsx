import { fetchOrders, reorder } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { OrderStatus, OrderSummary } from '@freshcart/types';

import { OrdersScreen } from './OrdersScreen';

import { createTestQueryClient } from '@/test/queryClient';

const RIYA = '00000000-0000-4000-8000-000000000003';
const LIVE = '00000000-0000-4000-8000-0000000000d1';
const PAST = '00000000-0000-4000-8000-0000000000d2';

const mockRouter = { push: jest.fn(), navigate: jest.fn() };
let mockSession: { status: string; session: unknown } = { status: 'signedOut', session: null };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  // Read lazily: the mock is made before mockRouter is.
  get router() {
    return mockRouter;
  },
}));
jest.mock('@/features/auth/session', () => ({ useSession: () => mockSession }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchOrders: jest.fn(),
  reorder: jest.fn(),
}));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const summary = (id: string, number: string, status: OrderStatus): OrderSummary => ({
  id,
  number,
  status,
  payMethod: 'cash',
  addressId: '00000000-0000-4000-8000-0000000000a1',
  slotId: '00000000-0000-4000-8000-0000000000b1',
  couponCode: null,
  subtotalCents: 2148,
  discountCents: 0,
  deliveryFeeCents: 0,
  totalCents: 2148,
  // 03:40 on 16 Dec in Dhaka (UTC+6).
  createdAt: '2026-12-15T21:40:00Z',
  itemCount: 12,
});

const signedIn = { status: 'signedIn', session: { user: { id: RIYA } } };

const renderOrders = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <OrdersScreen />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockSession = signedIn;
});

describe('OrdersScreen (US-42)', () => {
  it('asks a guest to sign in (US-A6)', async () => {
    mockSession = { status: 'signedOut', session: null };
    await renderOrders();
    expect(screen.getByRole('header', { name: 'Sign in to see your orders' })).toBeOnTheScreen();
    expect(fetchOrders).not.toHaveBeenCalled();
  });

  it("lists the user's orders, newest first, marking the current one Live", async () => {
    jest.mocked(fetchOrders).mockResolvedValue({
      orders: [summary(LIVE, 'FC-1043', 'out_for_delivery'), summary(PAST, 'FC-1042', 'delivered')],
      nextCursor: null,
    });
    await renderOrders();

    expect(
      await screen.findByLabelText(
        /^Order FC-1043, Live, On its way, .*Dec 16.*, 12 items · \$21\.48$/,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Order FC-1042, Delivered, /)).toBeOnTheScreen();
    expect(jest.mocked(fetchOrders).mock.calls[0]?.slice(1)).toEqual([RIYA, null]);
  });

  it('opens details for any order and tracking for the current one', async () => {
    jest.mocked(fetchOrders).mockResolvedValue({
      orders: [summary(LIVE, 'FC-1043', 'picking'), summary(PAST, 'FC-1042', 'delivered')],
      nextCursor: null,
    });
    await renderOrders();

    const details = await screen.findAllByRole('button', { name: 'Details' });
    expect(details).toHaveLength(2);
    await fireEvent.press(details[1] as (typeof details)[number]);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/orders/[id]',
      params: { id: PAST },
    });

    // Only the current order can be tracked.
    const track = screen.getAllByRole('button', { name: 'Track order' });
    expect(track).toHaveLength(1);
    await fireEvent.press(track[0] as (typeof track)[number]);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/orders/[id]/track',
      params: { id: LIVE },
    });
  });

  it('offers Reorder on past orders only (US-44)', async () => {
    jest.mocked(fetchOrders).mockResolvedValue({
      orders: [summary(LIVE, 'FC-1043', 'picking'), summary(PAST, 'FC-1042', 'delivered')],
      nextCursor: null,
    });
    jest.mocked(reorder).mockResolvedValue({ added: [], unavailable: [] });
    await renderOrders();

    const buttons = await screen.findAllByRole('button', { name: 'Reorder' });
    expect(buttons).toHaveLength(1);
    await fireEvent.press(buttons[0] as (typeof buttons)[number]);
    await waitFor(() => expect(jest.mocked(reorder).mock.calls[0]?.[1]).toBe(PAST));
  });

  it('shows an empty history with a way to start shopping', async () => {
    jest.mocked(fetchOrders).mockResolvedValue({ orders: [], nextCursor: null });
    await renderOrders();
    expect(await screen.findByText('No orders yet')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Start shopping' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/');
  });

  it('offers to try again when the history cannot be read', async () => {
    jest.mocked(fetchOrders).mockRejectedValueOnce(new Error('offline'));
    await renderOrders();
    expect(await screen.findByText("Couldn't load your orders")).toBeOnTheScreen();

    jest.mocked(fetchOrders).mockResolvedValue({ orders: [], nextCursor: null });
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No orders yet')).toBeOnTheScreen();
  });
});
