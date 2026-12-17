import { fetchAddresses, fetchCart } from '@freshcart/api';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Address, CartItem, CheckoutDraft } from '@freshcart/types';

import { useCheckoutDraft } from '../draftStore';

import { CheckoutScreen } from './CheckoutScreen';

import { useAuthStore } from '@/features/auth/store';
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
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: jest.fn() }),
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
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchAddresses: jest.fn(),
  fetchCart: jest.fn(),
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

const addressesMock = jest.mocked(fetchAddresses);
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
      payMethod: null,
      ...rest,
    },
  });
const continueButton = () => screen.getByRole('button', { name: 'Continue' });
const card = (label: string, n: number) =>
  screen.getByRole('radio', { name: `${label}, ${n} Market Street, Springfield` });

beforeEach(async () => {
  jest.clearAllMocks();
  mockStatus = 'signedIn';
  mockScreenOptions = {};
  useToastStore.setState({ queue: [] });
  useAuthStore.getState().reset();
  await useCheckoutDraft.persist.rehydrate();
  useCheckoutDraft.getState().clear();
  addressesMock.mockResolvedValue([home, work]);
  cartMock.mockResolvedValue([milk]);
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

    expect(await screen.findByText('Delivery slots are coming soon')).toBeOnTheScreen();
    expect(screen.getByLabelText('Checkout progress')).toHaveAccessibilityValue({
      text: 'Step 2 of 3, Delivery',
    });
    // No slot can be chosen until FC-24, so the shopper cannot go on yet.
    expect(continueButton()).toBeDisabled();
    expect(draft()).toMatchObject({ step: 'slot', addressId: home.id });
    expect(mockBack.prevent).toBe(true);
    expect(mockScreenOptions.gestureEnabled).toBe(false);

    await act(async () => mockBack.stepBack());
    expect(await screen.findByLabelText('Delivery address')).toBeOnTheScreen();
    expect(card('Home', 1)).toBeChecked();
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
    await fireEvent.press(place);
    expect(useToastStore.getState().queue[0]?.message).toBe('Placing orders is coming soon');
  });

  it('blocks placing the order while offline (US-34)', async () => {
    saved({ step: 'payment', addressId: work.id, slotId: SLOT, payMethod: 'card' });
    await renderScreen();
    await screen.findByLabelText('Payment method');
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByRole('button', { name: 'Checkout needs a connection' })).toBeDisabled();
    await act(async () => onlineManager.setOnline(true));
    expect(screen.getByRole('button', { name: /^Place order/ })).toBeEnabled();
  });
});
