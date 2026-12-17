import { fetchAddresses } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AccountScreen } from './AccountScreen';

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
}));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const renderAccount = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AccountScreen />
    </QueryClientProvider>,
  );

const signedIn = { status: 'signedIn', session: { user: { email: 'riya@example.com' } } };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchAddresses).mockResolvedValue([]);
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
});
