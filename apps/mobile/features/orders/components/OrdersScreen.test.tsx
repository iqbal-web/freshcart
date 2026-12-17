import { render, screen } from '@testing-library/react-native';

import { OrdersScreen } from './OrdersScreen';

let mockStatus = 'signedOut';
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }) }));
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/secureStorage');
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

describe('OrdersScreen', () => {
  it('asks a guest to sign in (US-A6)', async () => {
    mockStatus = 'signedOut';
    await render(<OrdersScreen />);
    expect(screen.getByRole('header', { name: 'Sign in to see your orders' })).toBeOnTheScreen();
  });

  it('shows an empty history to a signed-in user', async () => {
    mockStatus = 'signedIn';
    await render(<OrdersScreen />);
    expect(screen.getByText('No orders yet')).toBeOnTheScreen();
  });
});
