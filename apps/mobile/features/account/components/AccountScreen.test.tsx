import { fetchAddresses, fetchFavorites, fetchProfile, setNotifyOrders } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { AccountScreen } from './AccountScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { askForPush } from '@/features/notifications/push';
import { createTestQueryClient } from '@/test/queryClient';

const mockSignOut = jest.fn(() => Promise.resolve());
const mockPush = jest.fn();
let mockSession: { status: string; session: unknown } = { status: 'signedOut', session: null };

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/auth/session', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/useSignOut', () => ({ useSignOut: () => mockSignOut }));
jest.mock('@/lib/secureStorage');
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchAddresses: jest.fn(),
  fetchFavorites: jest.fn(),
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
const profile = (notifyOrders: boolean) => ({
  id: USER,
  fullName: null,
  phone: null,
  role: 'shopper' as const,
  locale: 'en',
  notifyOrders,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchAddresses).mockResolvedValue([]);
  jest.mocked(fetchFavorites).mockResolvedValue([]);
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
    expect(screen.getByText('riya@example.com')).toBeOnTheScreen();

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
});
