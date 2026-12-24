import { AppError, fetchAddresses, fetchCart, fetchSlots, placeOrder } from '@freshcart/api';
// The mocked sheet (test/setup.ts), the same object every component gets from useStripe.
import { useStripe as mockedSheet } from '@stripe/stripe-react-native';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Address, CartItem, CheckoutDraft, Slot } from '@freshcart/types';

import { useCheckoutDraft } from '../draftStore';
import { addDays, storeDay } from '../logic/slots';

import { CheckoutScreen } from './CheckoutScreen';

import { useAuthStore } from '@/features/auth/store';
import { useCouponStore } from '@/features/cart/couponStore';
import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const RIYA = '00000000-0000-4000-8000-000000000003';
const SLOT = '00000000-0000-4000-8000-0000000000b1';

let mockStatus = 'signedIn';
let mockScreenOptions: { gestureEnabled?: boolean } = {};
let mockBack: { prevent: boolean; stepBack: () => void } = {
  prevent: false,
  stepBack: () => undefined,
};
// One object, like expo-router's own router, so effects that use it run once.
const mockRouter = { push: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
const mockPush = mockRouter.push;
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePreventRemove: (prevent: boolean, stepBack: () => void) => {
    mockBack = { prevent, stepBack };
  },
  Stack: {
    Screen: ({ options }: { options: { gestureEnabled?: boolean } }) => {
      mockScreenOptions = options;
      return null;
    },
  },
}));
jest.mock('@/features/auth/session', () => ({
  useSession: () =>
    mockStatus === 'signedIn'
      ? { status: 'signedIn', session: { user: { id: RIYA } } }
      : { status: mockStatus },
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
// Card payments on unless a test turns them off (no publishable key).
let mockCardReady = true;
jest.mock('@/lib/stripe', () => ({
  cardPaymentsEnabled: () => mockCardReady,
  stripeReturnUrl: () => 'freshcart://stripe-redirect',
}));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchAddresses: jest.fn(),
  fetchCart: jest.fn(),
  fetchSlots: jest.fn(),
  placeOrder: jest.fn(),
}));

const address = (n: number, label: string, isDefault: boolean): Address => ({
  id: `00000000-0000-4000-8000-0000000000a${n}`,
  label,
  line1: `${n} Market Street`,
  line2: null,
  city: 'Springfield',
  lat: null,
  lng: null,
  isDefault,
});
const home = address(1, 'Home', false);
const work = address(2, 'Work', true);

const milk: CartItem = {
  product: {
    id: '00000000-0000-4000-8000-000000000001',
    categoryId: '00000000-0000-4000-8000-0000000000c1',
    name: 'Milk',
    slug: 'milk',
    unit: 'each',
    priceCents: 129,
    compareAtCents: null,
    imageUrl: null,
    available: 10,
  },
  qty: 2,
};

// Far ahead, so they never start during a run: 08:00–10:00 and 18:00–20:00 in Dhaka.
const slot = (n: number, startsAt: string, endsAt: string, remaining: number): Slot => ({
  id: `00000000-0000-4000-8000-0000000000b${n}`,
  startsAt,
  endsAt,
  zone: 'central',
  remaining,
});
const morning = slot(1, '2099-01-01T02:00:00Z', '2099-01-01T04:00:00Z', 2);
const evening = slot(2, '2099-01-01T12:00:00Z', '2099-01-01T14:00:00Z', 0);
const TODAY = storeDay();
const TOMORROW = addDays(TODAY, 1);

const addressesMock = jest.mocked(fetchAddresses);
const slotsMock = jest.mocked(fetchSlots);
const placeMock = jest.mocked(placeOrder);

const ORDER = {
  orderId: '00000000-0000-4000-8000-0000000000d1',
  orderNumber: 'FC-1042',
  totalCents: 557,
  clientSecret: null,
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** A checkout ready to place: Work, a slot, cash. */
const atPayment = () =>
  saved({ step: 'payment', addressId: work.id, slotId: SLOT, payMethod: 'cash' });
const sheet = jest.mocked(mockedSheet());
const CARD_ORDER = { ...ORDER, clientSecret: 'pi_1_secret_x' };
/** A checkout ready to place: Work, a slot, card. */
const atCardPayment = () =>
  saved({ step: 'payment', addressId: work.id, slotId: SLOT, payMethod: 'card' });
const toast = () => useToastStore.getState().queue.at(-1)?.message;
const cartMock = jest.mocked(fetchCart);
const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={createTestQueryClient()}>
        <CheckoutScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const draft = () => useCheckoutDraft.getState().draft;
const saved = (rest: Partial<CheckoutDraft>) =>
  useCheckoutDraft.setState({
    draft: {
      userId: RIYA,
      savedAt: Date.now(),
      step: 'address',
      addressId: null,
      slotId: null,
      slotDay: null,
      payMethod: null,
      requestId: null,
      awaitingPayment: false,
      ...rest,
    },
  });
const continueButton = () => screen.getByRole('button', { name: 'Continue' });
const card = (label: string, n: number) =>
  screen.getByRole('radio', { name: `${label}, ${n} Market Street, Springfield` });

beforeEach(async () => {
  jest.clearAllMocks();
  mockStatus = 'signedIn';
  mockCardReady = true;
  mockScreenOptions = {};
  sheet.presentPaymentSheet.mockResolvedValue({});
  useToastStore.setState({ queue: [] });
  useAuthStore.getState().reset();
  useCouponStore.getState().clear();
  await useCheckoutDraft.persist.rehydrate();
  useCheckoutDraft.getState().clear();
  addressesMock.mockResolvedValue([home, work]);
  cartMock.mockResolvedValue([milk]);
  slotsMock.mockImplementation((_client, day) =>
    Promise.resolve(day === TODAY ? [morning, evening] : []),
  );
});

describe('CheckoutScreen (FC-23)', () => {
  it('asks a guest to sign in, then comes back to checkout', async () => {
    mockStatus = 'signedOut';
    await renderScreen();
    expect(screen.getByText('Sign in to check out')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(useAuthStore.getState().returnTo).toBe('/checkout');
  });

  it('sends an empty cart back to shopping', async () => {
    cartMock.mockResolvedValue([]);
    await renderScreen();
    expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
  });

  it('starts at the address step with the default address chosen (US-30)', async () => {
    await renderScreen();
    expect(await screen.findByLabelText('Delivery address')).toBeOnTheScreen();
    expect(screen.getByLabelText('Checkout progress')).toHaveAccessibilityValue({
      text: 'Step 1 of 3, Address',
    });
    await waitFor(() => expect(card('Work', 2)).toBeChecked());
    expect(card('Home', 1)).not.toBeChecked();
    expect(continueButton()).toBeEnabled();
    // Back leaves checkout from the first step, and the iOS swipe works there.
    expect(mockBack.prevent).toBe(false);
    expect(mockScreenOptions.gestureEnabled).toBe(true);
  });

  it('asks for an address when none is saved', async () => {
    addressesMock.mockResolvedValue([]);
    await renderScreen();
    expect(await screen.findByText('Add a delivery address')).toBeOnTheScreen();
    expect(continueButton()).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));
    expect(mockPush).toHaveBeenCalledWith('/addresses/new');
  });

  it('continues to the slot step and steps back with the choice kept', async () => {
    await renderScreen();
    await screen.findByLabelText('Delivery address');
    await fireEvent.press(card('Home', 1));
    await fireEvent.press(continueButton());

    expect(await screen.findByText('When should we deliver?')).toBeOnTheScreen();
    expect(screen.getByLabelText('Checkout progress')).toHaveAccessibilityValue({
      text: 'Step 2 of 3, Delivery',
    });
    expect(continueButton()).toBeDisabled();
    expect(draft()).toMatchObject({ step: 'slot', addressId: home.id });
    expect(mockBack.prevent).toBe(true);
    expect(mockScreenOptions.gestureEnabled).toBe(false);

    await act(async () => mockBack.stepBack());
    expect(await screen.findByLabelText('Delivery address')).toBeOnTheScreen();
    expect(card('Home', 1)).toBeChecked();
  });

  it("offers today's slots on the store clock, with full ones disabled (US-31)", async () => {
    saved({ step: 'slot', addressId: work.id });
    await renderScreen();
    expect(await screen.findByLabelText('Delivery slot')).toBeOnTheScreen();
    expect(slotsMock).toHaveBeenCalledWith({}, TODAY);
    expect(screen.getByRole('button', { name: 'Today' })).toBeSelected();

    const open = screen.getByRole('radio', { name: '8 AM–10 AM, 2 spots left' });
    const full = screen.getByRole('radio', { name: '6 PM–8 PM, Full' });
    expect(full).toBeDisabled();
    expect(continueButton()).toBeDisabled();

    await fireEvent.press(open);
    expect(open).toBeChecked();
    expect(draft()).toMatchObject({ slotId: morning.id, slotDay: TODAY });
    expect(continueButton()).toBeEnabled();
    await fireEvent.press(continueButton());
    expect(await screen.findByLabelText('Payment method')).toBeOnTheScreen();
  });

  it('switches day and says when a day has no slots left', async () => {
    saved({ step: 'slot', addressId: work.id });
    await renderScreen();
    await screen.findByLabelText('Delivery slot');
    await fireEvent.press(screen.getByRole('button', { name: 'Tomorrow' }));

    expect(await screen.findByText('No slots left this day')).toBeOnTheScreen();
    expect(slotsMock).toHaveBeenCalledWith({}, TOMORROW);
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toBeSelected();
  });

  it("reopens on the chosen slot's day (US-35)", async () => {
    slotsMock.mockImplementation((_client, day) =>
      Promise.resolve(day === TOMORROW ? [morning] : []),
    );
    saved({ step: 'slot', addressId: work.id, slotId: morning.id, slotDay: TOMORROW });
    await renderScreen();
    expect(await screen.findByRole('radio', { name: /^8 AM–10 AM/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toBeSelected();
    expect(continueButton()).toBeEnabled();
  });

  it('asks for another slot when the chosen one fills up', async () => {
    slotsMock.mockResolvedValue([{ ...morning, remaining: 0 }]);
    saved({ step: 'slot', addressId: work.id, slotId: morning.id, slotDay: TODAY });
    await renderScreen();
    expect(
      await screen.findByText('Your slot has just filled up. Pick another time.'),
    ).toBeOnTheScreen();
    expect(continueButton()).toBeDisabled();
  });

  it('offers a retry when slots cannot load', async () => {
    slotsMock.mockRejectedValue(new Error('offline'));
    saved({ step: 'slot', addressId: work.id });
    await renderScreen();
    expect(await screen.findByText("Couldn't load delivery slots")).toBeOnTheScreen();
    slotsMock.mockResolvedValue([morning]);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('radio', { name: /^8 AM–10 AM/ })).toBeOnTheScreen();
  });

  it('reopens a saved draft at the payment step (US-35)', async () => {
    saved({ step: 'payment', addressId: work.id, slotId: SLOT });
    await renderScreen();
    expect(await screen.findByLabelText('Payment method')).toBeOnTheScreen();
    const place = screen.getByRole('button', { name: 'Place order · $5.57' });
    expect(place).toBeDisabled();

    await fireEvent.press(screen.getByRole('radio', { name: /^Cash on delivery/ }));
    expect(draft()).toMatchObject({ payMethod: 'cash' });
    expect(place).toBeEnabled();
  });

  it('keeps card off when the app has no Stripe key (FC-26)', async () => {
    mockCardReady = false;
    saved({ step: 'payment', addressId: work.id, slotId: SLOT, payMethod: 'card' });
    await renderScreen();
    const card = await screen.findByRole('radio', {
      name: /^Card, .*Card payments aren't set up in this app$/,
    });
    expect(card).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Place order/ })).toBeDisabled();
  });

  it('places a cash order once and opens the order-placed screen (US-33)', async () => {
    useCouponStore.getState().apply('FRESH10');
    placeMock.mockResolvedValue(ORDER);
    atPayment();
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /^Place order/ }));

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({
        pathname: '/order-placed',
        params: { id: ORDER.orderId, number: 'FC-1042', total: '557' },
      }),
    );
    expect(placeMock).toHaveBeenCalledTimes(1);
    expect(placeMock).toHaveBeenCalledWith(
      {},
      {
        addressId: work.id,
        slotId: SLOT,
        payMethod: 'cash',
        requestId: expect.stringMatching(UUID) as string,
        coupon: 'FRESH10',
      },
    );
    expect(draft()).toBeNull();
    expect(useCouponStore.getState().code).toBeNull();
    // Checkout may be left now: Back no longer steps back.
    expect(mockBack.prevent).toBe(false);
  });

  it('retries a failed attempt with the same request id', async () => {
    placeMock
      .mockRejectedValueOnce(new AppError('network', { retryable: true }))
      .mockResolvedValueOnce(ORDER);
    atPayment();
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /^Place order/ }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled(), { timeout: 4000 });
    const ids = placeMock.mock.calls.map(([, input]) => input.requestId);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
  });

  it('sends a full slot back to the Delivery step', async () => {
    placeMock.mockRejectedValue(new AppError('slot_unavailable'));
    atPayment();
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /^Place order/ }));

    expect(await screen.findByText('When should we deliver?')).toBeOnTheScreen();
    expect(toast()).toBe('That delivery slot just filled up. Pick another time.');
    expect(placeMock).toHaveBeenCalledTimes(1);
  });

  it('sends the shopper to the cart when items ran out, naming them', async () => {
    placeMock.mockRejectedValue(new AppError('out_of_stock', { items: ['Milk', 'Eggs'] }));
    atPayment();
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /^Place order/ }));

    await waitFor(() => expect(mockRouter.navigate).toHaveBeenCalledWith('/cart'));
    expect(toast()).toBe('Sorry, Milk, Eggs just ran out. Check your cart and try again.');
    expect(mockBack.prevent).toBe(false);
  });

  it('drops a coupon that no longer applies and stays to show the new total', async () => {
    useCouponStore.getState().apply('FRESH10');
    placeMock.mockRejectedValue(new AppError('coupon_invalid'));
    atPayment();
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /^Place order/ }));

    await waitFor(() => expect(useCouponStore.getState().code).toBeNull());
    expect(toast()).toBe(
      "Your coupon no longer applies, so we've removed it. Check the new total.",
    );
    expect(screen.getByLabelText('Payment method')).toBeOnTheScreen();
  });

  it('blocks placing the order while offline (US-34)', async () => {
    atPayment();
    await renderScreen();
    await screen.findByLabelText('Payment method');
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByRole('button', { name: 'Checkout needs a connection' })).toBeDisabled();
    await act(async () => onlineManager.setOnline(true));
    expect(screen.getByRole('button', { name: /^Place order/ })).toBeEnabled();
  });
});

describe('CheckoutScreen card payments (FC-26, US-32)', () => {
  const placeOrderButton = () => screen.findByRole('button', { name: /^Place order/ });

  it('pays a card order in PaymentSheet and opens the order-placed screen as paid', async () => {
    placeMock.mockResolvedValue(CARD_ORDER);
    atCardPayment();
    await renderScreen();
    await fireEvent.press(await placeOrderButton());

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({
        pathname: '/order-placed',
        params: { id: ORDER.orderId, number: 'FC-1042', total: '557', paid: 'card' },
      }),
    );
    expect(sheet.initPaymentSheet).toHaveBeenCalledWith({
      merchantDisplayName: 'FreshCart',
      paymentIntentClientSecret: 'pi_1_secret_x',
      returnURL: 'freshcart://stripe-redirect',
    });
    expect(draft()).toBeNull();
  });

  it('keeps a closed payment waiting and finishes it with the same order', async () => {
    placeMock.mockResolvedValue(CARD_ORDER);
    sheet.presentPaymentSheet.mockResolvedValueOnce({
      error: { code: 'Canceled', message: 'Closed', localizedMessage: 'Closed' },
    } as never);
    atCardPayment();
    await renderScreen();
    await fireEvent.press(await placeOrderButton());

    const finish = await screen.findByRole('button', { name: 'Finish paying' });
    expect(toast()).toBe('Payment not finished. Your order is held for 30 minutes.');
    expect(draft()).toMatchObject({ awaitingPayment: true, step: 'payment' });
    expect(
      screen.getByRole('radio', { name: /^Cash on delivery, .*paid by card$/ }),
    ).toBeDisabled();
    // The order is placed: Back may leave checkout.
    expect(mockBack.prevent).toBe(false);

    await fireEvent.press(finish);
    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith(
        expect.objectContaining({ params: expect.objectContaining({ paid: 'card' }) as object }),
      ),
    );
    const ids = placeMock.mock.calls.map(([, input]) => input.requestId);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
  });

  it('says so when the card is declined', async () => {
    placeMock.mockResolvedValue(CARD_ORDER);
    sheet.presentPaymentSheet.mockResolvedValueOnce({
      error: { code: 'Failed', message: 'Declined', localizedMessage: 'Declined' },
    } as never);
    atCardPayment();
    await renderScreen();
    await fireEvent.press(await placeOrderButton());

    expect(await screen.findByRole('button', { name: 'Finish paying' })).toBeEnabled();
    expect(toast()).toBe("Your payment didn't go through. Try again or use another card.");
  });

  it('resumes a waiting payment after a restart, with the cart already empty', async () => {
    cartMock.mockResolvedValue([]);
    saved({
      step: 'payment',
      addressId: work.id,
      slotId: SLOT,
      payMethod: 'card',
      requestId: '00000000-0000-4000-8000-0000000000c1',
      awaitingPayment: true,
    });
    await renderScreen();
    expect(await screen.findByRole('button', { name: 'Finish paying' })).toBeEnabled();
    expect(
      screen.getByText('Your order is placed and held for 30 minutes while you pay.'),
    ).toBeOnTheScreen();
  });

  it('keeps the order waiting when payments cannot be reached', async () => {
    placeMock.mockRejectedValue(new AppError('payment_unavailable'));
    atCardPayment();
    await renderScreen();
    await fireEvent.press(await placeOrderButton());

    expect(await screen.findByRole('button', { name: 'Finish paying' })).toBeOnTheScreen();
    expect(draft()).toMatchObject({ awaitingPayment: true });
    expect(sheet.presentPaymentSheet).not.toHaveBeenCalled();
  });

  it('tells the shopper an unpaid order expired and sends them to the cart', async () => {
    placeMock.mockRejectedValue(new AppError('order_expired'));
    saved({
      step: 'payment',
      addressId: work.id,
      slotId: SLOT,
      payMethod: 'card',
      awaitingPayment: true,
    });
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: 'Finish paying' }));

    await waitFor(() => expect(mockRouter.navigate).toHaveBeenCalledWith('/cart'));
    expect(toast()).toBe("Your order was cancelled because it wasn't paid within 30 minutes.");
    expect(draft()).toBeNull();
  });
});
