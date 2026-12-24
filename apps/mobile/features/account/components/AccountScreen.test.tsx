import {
  fetchAccountSummary,
  fetchAddresses,
  fetchFavorites,
  fetchProfile,
  reorder,
  setNotifyOrders,
} from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { AccountScreen } from './AccountScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { askForPush } from '@/features/notifications/push';
import { createTestQueryClient } from '@/test/queryClient';

const mockSignOut = jest.fn(() => Promise.resolve());
const mockPush = jest.fn();
const mockNavigate = jest.fn();
let mockSession: { status: string; session: unknown } = { status: 'signedOut', session: null };

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
  get router() {
    return { push: mockPush, navigate: mockNavigate };
  },
}));
jest.mock('@/features/auth/session', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/useSignOut', () => ({ useSignOut: () => mockSignOut }));
jest.mock('@/lib/secureStorage');
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchAddresses: jest.fn(),
  fetchFavorites: jest.fn(),
  fetchAccountSummary: jest.fn(),
  reorder: jest.fn(),
  fetchProfile: jest.fn(),
  setNotifyOrders: jest.fn(),
}));
jest.mock('@/features/notifications/push', () => ({ askForPush: jest.fn() }));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const renderAccount = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AccountScreen />
    </QueryClientProvider>,
  );

// After a switch change the profile is read again; waiting for it ends the test with no update pending.
const saveSettled = () => waitFor(() => expect(fetchProfile).toHaveBeenCalledTimes(2));

const USER = '00000000-0000-4000-8000-0000000000b1';
const signedIn = {
  status: 'signedIn',
  session: { user: { id: USER, email: 'riya@example.com' } },
};
const LAST_ORDER = '00000000-0000-4000-8000-0000000000d1';
const summary = { orderCount: 3, savedCents: 640, lastOrderId: LAST_ORDER };
const profile = (notifyOrders: boolean) => ({
  id: USER,
  fullName: 'Riya Sen',
  phone: '+8801700000000',
  role: 'shopper' as const,
  locale: 'en',
  notifyOrders,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchAddresses).mockResolvedValue([]);
  jest.mocked(fetchFavorites).mockResolvedValue([]);
  jest.mocked(fetchAccountSummary).mockResolvedValue(summary);
  jest.mocked(fetchProfile).mockResolvedValue(profile(true));
  jest.mocked(setNotifyOrders).mockResolvedValue(undefined);
  jest.mocked(askForPush).mockResolvedValue('granted');
  useToastStore.setState({ queue: [] });
});

describe('AccountScreen', () => {
  it('asks a guest to sign in (US-A6)', async () => {
    mockSession = { status: 'signedOut', session: null };
    await renderAccount();
    expect(screen.getByRole('header', { name: 'Sign in to your account' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Addresses/ })).not.toBeOnTheScreen();
  });

  it('shows who is signed in and signs out (US-A8)', async () => {
    mockSession = signedIn;
    await renderAccount();
    expect(await screen.findByRole('header', { name: 'Riya Sen' })).toBeOnTheScreen();
    // Decorative: hidden from screen readers, which hear the name.
    expect(screen.getByText('RS', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('riya@example.com · +8801700000000')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });

  it('opens saved addresses, with how many there are (FC-22)', async () => {
    mockSession = signedIn;
    jest.mocked(fetchAddresses).mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-0000000000a1',
        label: 'Home',
        line1: '12 Market Street',
        line2: null,
        city: 'Springfield',
        lat: null,
        lng: null,
        isDefault: true,
      },
    ]);
    await renderAccount();
    const row = await screen.findByRole('button', { name: 'Addresses, 1 saved' });
    await fireEvent.press(row);
    expect(mockPush).toHaveBeenCalledWith('/account/addresses');
  });

  it('opens the wishlist, with how many are saved (FC-31)', async () => {
    mockSession = signedIn;
    jest.mocked(fetchFavorites).mockResolvedValue([
      {
        product: {
          id: '00000000-0000-4000-8000-000000000001',
          categoryId: '00000000-0000-4000-8000-0000000000c1',
          name: 'Avocado',
          slug: 'avocado',
          unit: 'each',
          priceCents: 149,
          compareAtCents: null,
          imageUrl: null,
          available: 10,
        },
        savedPriceCents: 149,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ]);
    await renderAccount();
    const row = await screen.findByRole('button', { name: 'Wishlist, 1 saved' });
    await fireEvent.press(row);
    expect(mockPush).toHaveBeenCalledWith('/account/wishlist');
  });

  it('turns order updates off and saves it (US-41)', async () => {
    mockSession = signedIn;
    await renderAccount();
    const toggle = await screen.findByRole('switch', { name: 'Order updates' });
    expect(toggle).toBeChecked();

    jest.mocked(fetchProfile).mockResolvedValue(profile(false));
    await fireEvent.press(toggle);
    expect(screen.getByRole('switch', { name: 'Order updates' })).not.toBeChecked();
    await waitFor(() =>
      expect(jest.mocked(setNotifyOrders).mock.calls[0]?.slice(1)).toEqual([USER, false]),
    );
    await saveSettled();
  });

  it('puts order updates back with a toast when the save fails', async () => {
    mockSession = signedIn;
    jest.mocked(setNotifyOrders).mockRejectedValue(new Error('offline'));
    await renderAccount();
    await fireEvent.press(await screen.findByRole('switch', { name: 'Order updates' }));

    await waitFor(() =>
      expect(useToastStore.getState().queue[0]?.message).toBe(
        "Couldn't change order updates. Try again.",
      ),
    );
    expect(screen.getByRole('switch', { name: 'Order updates' })).toBeChecked();
    await saveSettled();
  });

  it('shows no order updates switch to a guest', async () => {
    mockSession = { status: 'signedOut', session: null };
    await renderAccount();
    expect(screen.queryByRole('switch')).not.toBeOnTheScreen();
    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it('asks for permission when order updates are turned on (ADR-041)', async () => {
    mockSession = signedIn;
    jest.mocked(fetchProfile).mockResolvedValue(profile(false));
    await renderAccount();
    await fireEvent.press(await screen.findByRole('switch', { name: 'Order updates' }));

    await waitFor(() => expect(askForPush).toHaveBeenCalledWith(USER));
    expect(useToastStore.getState().queue).toEqual([]);
    await saveSettled();
  });

  it('points to Settings when notifications are blocked', async () => {
    mockSession = signedIn;
    jest.mocked(fetchProfile).mockResolvedValue(profile(false));
    jest.mocked(askForPush).mockResolvedValue('denied');
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await renderAccount();
    await fireEvent.press(await screen.findByRole('switch', { name: 'Order updates' }));

    await waitFor(() =>
      expect(useToastStore.getState().queue[0]?.message).toBe(
        'Notifications are off for FreshCart. Allow them in Settings.',
      ),
    );
    useToastStore.getState().queue[0]?.action?.onPress();
    expect(openSettings).toHaveBeenCalled();
    await saveSettled();
  });

  it('does not ask when order updates are turned off', async () => {
    mockSession = signedIn;
    await renderAccount();
    await fireEvent.press(await screen.findByRole('switch', { name: 'Order updates' }));
    expect(askForPush).not.toHaveBeenCalled();
    await saveSettled();
  });

  it('shows the email when there is no name yet', async () => {
    mockSession = signedIn;
    jest.mocked(fetchProfile).mockResolvedValue({ ...profile(true), fullName: null, phone: null });
    await renderAccount();
    expect(await screen.findByRole('header', { name: 'Your account' })).toBeOnTheScreen();
    expect(screen.getByText('riya@example.com')).toBeOnTheScreen();
  });

  it('shows orders, wishlist and savings, opening what they count (US-50)', async () => {
    mockSession = signedIn;
    await renderAccount();
    await fireEvent.press(await screen.findByRole('button', { name: '3 3 orders' }));
    expect(mockPush).toHaveBeenCalledWith('/account/orders');
    await fireEvent.press(screen.getByRole('button', { name: '0 saved items' }));
    expect(mockPush).toHaveBeenCalledWith('/account/wishlist');
    expect(screen.getByLabelText('$6.40 saved with deals')).toBeOnTheScreen();
  });

  it('opens order history from the menu', async () => {
    mockSession = signedIn;
    await renderAccount();
    await fireEvent.press(await screen.findByRole('button', { name: 'Order history, 3 orders' }));
    expect(mockPush).toHaveBeenCalledWith('/account/orders');
  });

  it('puts the last order back in the cart with Buy again', async () => {
    mockSession = signedIn;
    jest
      .mocked(reorder)
      .mockResolvedValue({ added: [{ productId: USER, qty: 2 }], unavailable: [] });
    await renderAccount();
    await fireEvent.press(await screen.findByRole('button', { name: /^Buy again/ }));
    await waitFor(() => expect(reorder).toHaveBeenCalledWith({}, LAST_ORDER));
    await waitFor(() =>
      expect(useToastStore.getState().queue.at(-1)?.message).toBe('Added 2 items to your cart'),
    );
  });

  it('hides Buy again before a first order', async () => {
    mockSession = signedIn;
    jest
      .mocked(fetchAccountSummary)
      .mockResolvedValue({ orderCount: 0, savedCents: 0, lastOrderId: null });
    await renderAccount();
    expect(
      await screen.findByRole('button', { name: 'Order history, 0 orders' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Buy again/ })).not.toBeOnTheScreen();
  });

  it('says help is coming', async () => {
    mockSession = signedIn;
    await renderAccount();
    await fireEvent.press(screen.getByRole('button', { name: 'Help and support' }));
    expect(useToastStore.getState().queue.at(-1)?.message).toBe('Help is coming soon.');
  });

  it('opens Edit profile from the header (FC-32)', async () => {
    mockSession = signedIn;
    await renderAccount();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit profile' }));
    expect(mockPush).toHaveBeenCalledWith('/account/profile');
  });
});
