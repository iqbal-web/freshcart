import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { WelcomeScreen } from './WelcomeScreen';

const mockRouter = { push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/lib/secureStorage');

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().reset();
});

describe('WelcomeScreen (US-A1)', () => {
  it('offers Create account, Sign in and guest mode', async () => {
    await render(<WelcomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-up');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
  });

  it('lets a visitor continue as a guest, straight to Home', async () => {
    await render(<WelcomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue as guest' }));
    expect(useAuthStore.getState().isGuest).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});
