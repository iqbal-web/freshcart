import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AccountScreen } from './AccountScreen';

const mockSignOut = jest.fn(() => Promise.resolve());
let mockSession: { status: string; session: unknown } = { status: 'signedOut', session: null };

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/features/auth/session', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/useSignOut', () => ({ useSignOut: () => mockSignOut }));
jest.mock('@/lib/secureStorage');
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

describe('AccountScreen', () => {
  it('asks a guest to sign in (US-A6)', async () => {
    mockSession = { status: 'signedOut', session: null };
    await render(<AccountScreen />);
    expect(screen.getByRole('header', { name: 'Sign in to your account' })).toBeOnTheScreen();
  });

  it('shows who is signed in and signs out (US-A8)', async () => {
    mockSession = { status: 'signedIn', session: { user: { email: 'riya@example.com' } } };
    await render(<AccountScreen />);
    expect(screen.getByText('riya@example.com')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });
});
