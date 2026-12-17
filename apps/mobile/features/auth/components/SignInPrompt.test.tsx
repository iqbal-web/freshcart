import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { SignInPrompt } from './SignInPrompt';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/lib/secureStorage');

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().reset();
});

describe('SignInPrompt (US-A6)', () => {
  it('opens sign in and comes back here afterwards', async () => {
    await render(<SignInPrompt title="Sign in to see your orders" body="…" returnTo="/orders" />);
    expect(screen.getByRole('header', { name: 'Sign in to see your orders' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(useAuthStore.getState().returnTo).toBe('/orders');
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
  });

  it('offers to create an account', async () => {
    await render(<SignInPrompt title="Sign in" body="…" returnTo="/account" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(useAuthStore.getState().returnTo).toBe('/account');
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-up');
  });
});
