import { fetchOrder } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { OrderStatus, TrackedOrder } from '@freshcart/types';

import { OrderDetailsScreen } from './OrderDetailsScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const ORDER = '00000000-0000-4000-8000-0000000000d1';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchOrder: jest.fn(),
}));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const order = (over: Partial<TrackedOrder> = {}): TrackedOrder => ({
  id: ORDER,
  number: 'FC-1042',
  status: 'delivered',
  payMethod: 'cash',
  addressId: '00000000-0000-4000-8000-0000000000a1',
  slotId: '00000000-0000-4000-8000-0000000000b1',
  couponCode: 'FRESH10',
  subtotalCents: 2148,
  discountCents: 215,
  deliveryFeeCents: 0,
  totalCents: 1933,
  createdAt: '2026-12-15T21:40:00Z',
  items: [
    {
      productId: '00000000-0000-4000-8000-000000000001',
      name: 'Organic Whole milk',
      unit: '1 L',
      unitPriceCents: 179,
      qty: 12,
    },
  ],
  // 08:00–10:00 on 16 Dec in Dhaka (UTC+6).
  slot: { startsAt: '2026-12-16T02:00:00Z', endsAt: '2026-12-16T04:00:00Z' },
  address: { label: 'Home', line1: '43 Market Street' },
  ...over,
});

const renderDetails = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <OrderDetailsScreen id={ORDER} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ queue: [] });
});

describe('OrderDetailsScreen (US-43)', () => {
  it('shows each line at the price paid, and the totals as charged', async () => {
    jest.mocked(fetchOrder).mockResolvedValue(order());
    await renderDetails();

    expect(await screen.findByRole('header', { name: 'Order FC-1042' })).toBeOnTheScreen();
    expect(screen.getByText('Delivered')).toBeOnTheScreen();
    expect(screen.getByLabelText('Organic Whole milk, 1 L, 12 × $1.79, $21.48')).toBeOnTheScreen();
    expect(screen.getByText('Subtotal (12 items)')).toBeOnTheScreen();
    expect(screen.getByText('Discount (FRESH10)')).toBeOnTheScreen();
    expect(screen.getByText('−$2.15')).toBeOnTheScreen();
    expect(screen.getByText('Free')).toBeOnTheScreen();
    expect(screen.getByText('$19.33')).toBeOnTheScreen();
  });

  it('shows when and where it was delivered, and how it was paid', async () => {
    jest.mocked(fetchOrder).mockResolvedValue(order());
    await renderDetails();

    expect(await screen.findByText(/Wed.*Dec 16, 8\sAM–10\sAM/)).toBeOnTheScreen();
    expect(screen.getByText('Home · 43 Market Street')).toBeOnTheScreen();
    expect(screen.getByText('Cash on delivery')).toBeOnTheScreen();
  });

  it('says so when the address is no longer saved', async () => {
    jest.mocked(fetchOrder).mockResolvedValue(order({ address: null, payMethod: 'card' }));
    await renderDetails();
    expect(await screen.findByText('This address is no longer saved')).toBeOnTheScreen();
    expect(screen.getByText('Card')).toBeOnTheScreen();
  });

  it.each<[OrderStatus, boolean]>([
    ['picking', true],
    ['out_for_delivery', true],
    ['delivered', false],
    ['cancelled', false],
  ])('offers Track order while it is %s: %s', async (status, offered) => {
    jest.mocked(fetchOrder).mockResolvedValue(order({ status }));
    await renderDetails();
    await screen.findByRole('header', { name: 'Order FC-1042' });

    const track = screen.queryByRole('button', { name: 'Track order' });
    if (track === null) {
      expect(offered).toBe(false);
      return;
    }
    expect(offered).toBe(true);
    await fireEvent.press(track);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/orders/[id]/track',
      params: { id: ORDER },
    });
  });

  it('gives the order number with Get help', async () => {
    jest.mocked(fetchOrder).mockResolvedValue(order());
    await renderDetails();
    await fireEvent.press(await screen.findByRole('button', { name: 'Get help with this order' }));
    expect(useToastStore.getState().queue[0]?.message).toBe(
      'Order help is coming soon. Quote FC-1042 when you contact us.',
    );
  });

  it('says when the order does not exist or is not yours', async () => {
    jest.mocked(fetchOrder).mockResolvedValue(null);
    await renderDetails();
    expect(await screen.findByText("We can't find this order")).toBeOnTheScreen();
  });
});
