import { fetchOrder, fetchOrderEvents, subscribeOrderEvents } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import type { OrderEvent, OrderStatus, TrackedOrder } from '@freshcart/types';

import { TrackingScreen } from './TrackingScreen';

import { useCheckoutDraft } from '@/features/checkout/draftStore';
import { addDays, storeDay } from '@/features/checkout/logic/slots';
import { createTestQueryClient } from '@/test/queryClient';

const RIYA = '00000000-0000-4000-8000-000000000003';
const ORDER = '00000000-0000-4000-8000-0000000000d1';

const mockRouter = { navigate: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/features/auth/session', () => ({
  useSession: () => ({ status: 'signedIn', session: { user: { id: RIYA } } }),
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchOrder: jest.fn(),
  fetchOrderEvents: jest.fn(),
  subscribeOrderEvents: jest.fn(),
}));

// 08:00–10:00 tomorrow in Dhaka (UTC+6).
const TOMORROW = addDays(storeDay(), 1);
const slot = { startsAt: `${TOMORROW}T02:00:00Z`, endsAt: `${TOMORROW}T04:00:00Z` };

const order = (status: OrderStatus, payMethod: 'card' | 'cash' = 'card'): TrackedOrder => ({
  id: ORDER,
  number: 'FC-1042',
  status,
  payMethod,
  addressId: '00000000-0000-4000-8000-0000000000a1',
  slotId: '00000000-0000-4000-8000-0000000000b1',
  couponCode: null,
  subtotalCents: 258,
  discountCents: 0,
  deliveryFeeCents: 299,
  totalCents: 557,
  createdAt: '2026-12-18T08:00:00Z',
  items: [
    {
      productId: '00000000-0000-4000-8000-000000000001',
      name: 'Milk',
      unit: '1 l',
      unitPriceCents: 129,
      qty: 2,
    },
  ],
  slot,
  address: { label: 'Home', line1: '12 Market Street' },
});
let nextId = 1;
const event = (status: OrderStatus, createdAt = '2026-12-18T08:00:00Z'): OrderEvent => ({
  id: nextId++,
  orderId: ORDER,
  status,
  note: null,
  createdAt,
});

const orderMock = jest.mocked(fetchOrder);
const eventsMock = jest.mocked(fetchOrderEvents);
const subscribeMock = jest.mocked(subscribeOrderEvents);
const stop = jest.fn();
/** The listeners the screen gave Realtime, to play events and reconnects. */
const live = () => subscribeMock.mock.calls.at(-1)?.[2];

const renderScreen = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <TrackingScreen id={ORDER} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  nextId = 1;
  useCheckoutDraft.getState().clear();
  subscribeMock.mockReturnValue(stop);
});

describe('TrackingScreen (FC-27, US-40)', () => {
  it('shows when a card order arrives and where it is on the timeline', async () => {
    orderMock.mockResolvedValue(order('paid'));
    eventsMock.mockResolvedValue([event('pending_payment'), event('paid')]);
    await renderScreen();

    expect(await screen.findByText('Tomorrow, 8 AM–10 AM')).toBeOnTheScreen();
    expect(screen.getByText('Order FC-1042 · Home')).toBeOnTheScreen();
    expect(screen.getByText('Live')).toBeOnTheScreen();
    expect(screen.getByLabelText('Order placed, done, We have your order')).toBeOnTheScreen();
    expect(screen.getByLabelText('Payment confirmed, now, Paid by card')).toBeOnTheScreen();
    expect(screen.getByLabelText('Delivered, not yet')).toBeOnTheScreen();
    expect(screen.getByText('2 items · $5.57')).toBeOnTheScreen();
    expect(subscribeMock).toHaveBeenCalledWith({}, ORDER, expect.any(Object));
  });

  it('says a cash order is confirmed and paid on delivery', async () => {
    orderMock.mockResolvedValue(order('paid', 'cash'));
    eventsMock.mockResolvedValue([event('paid')]);
    await renderScreen();

    expect(
      await screen.findByLabelText('Order confirmed, now, Pay in cash when it arrives'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Cash on delivery')).toBeOnTheScreen();
  });

  it('moves along as events arrive live, once each, and announces them', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    orderMock.mockResolvedValue(order('paid'));
    eventsMock.mockResolvedValue([event('paid')]);
    await renderScreen();
    await screen.findByLabelText(/^Payment confirmed, now/);

    const picking = event('picking', '2026-12-18T08:30:00Z');
    await act(async () => {
      live()?.onEvent(picking);
      live()?.onEvent(picking);
    });
    // React Query tells the screen on its next tick.
    expect(
      await screen.findByLabelText('Picking your items, now, A shopper is filling your bags'),
    ).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Picking your items');
    expect(announce).toHaveBeenCalledTimes(1);

    await act(async () => live()?.onEvent(event('out_for_delivery', '2026-12-18T09:00:00Z')));
    expect(await screen.findByText('On its way')).toBeOnTheScreen();
    expect(screen.getByText('By 10 AM')).toBeOnTheScreen();
  });

  it('reads the order again when Realtime reconnects', async () => {
    orderMock.mockResolvedValue(order('paid'));
    eventsMock.mockResolvedValue([event('paid')]);
    await renderScreen();
    await screen.findByText('Tomorrow, 8 AM–10 AM');
    const reads = eventsMock.mock.calls.length;

    eventsMock.mockResolvedValue([event('paid'), event('picking', '2026-12-18T08:30:00Z')]);
    await act(async () => live()?.onReady?.());
    await waitFor(() => expect(eventsMock.mock.calls.length).toBeGreaterThan(reads));
    expect(await screen.findByLabelText(/^Picking your items, now/)).toBeOnTheScreen();
  });

  it('stops listening when it closes', async () => {
    orderMock.mockResolvedValue(order('paid'));
    eventsMock.mockResolvedValue([]);
    const view = await renderScreen();
    await screen.findByText('Tomorrow, 8 AM–10 AM');
    await view.unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('shows the delivery time once delivered, with every step done', async () => {
    orderMock.mockResolvedValue(order('delivered'));
    eventsMock.mockResolvedValue([event('delivered', `${TOMORROW}T03:42:00Z`)]);
    await renderScreen();

    expect(await screen.findByText('Delivered at')).toBeOnTheScreen();
    expect(screen.getByText('9:42 AM')).toBeOnTheScreen();
    expect(screen.queryByText('Live')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Delivered, done, Enjoy your groceries')).toBeOnTheScreen();
  });

  it('offers Finish paying for a card order still waiting for its payment', async () => {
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
    orderMock.mockResolvedValue(order('pending_payment'));
    eventsMock.mockResolvedValue([event('pending_payment')]);
    await renderScreen();

    await fireEvent.press(await screen.findByRole('button', { name: 'Finish paying' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/checkout');
  });

  it('says a cancelled card order is cancelled and its money comes back', async () => {
    orderMock.mockResolvedValue(order('cancelled'));
    eventsMock.mockResolvedValue([event('pending_payment'), event('cancelled')]);
    await renderScreen();

    expect(await screen.findByText('Order cancelled')).toBeOnTheScreen();
    expect(screen.getByText(/money is on its way back to your card/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Order progress')).not.toBeOnTheScreen();
  });

  it('says so when the order does not exist or is not yours', async () => {
    orderMock.mockResolvedValue(null);
    eventsMock.mockResolvedValue([]);
    await renderScreen();
    expect(await screen.findByText("We can't find this order")).toBeOnTheScreen();
  });

  it('offers a retry when the order cannot be loaded', async () => {
    orderMock.mockRejectedValue(new Error('offline'));
    eventsMock.mockResolvedValue([]);
    await renderScreen();
    expect(
      await screen.findByText("Couldn't load your order", {}, { timeout: 4000 }),
    ).toBeOnTheScreen();
    orderMock.mockResolvedValue(order('paid'));
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Tomorrow, 8 AM–10 AM')).toBeOnTheScreen();
  });
});
