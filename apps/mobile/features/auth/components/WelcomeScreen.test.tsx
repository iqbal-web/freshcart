import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { WelcomeScreen } from './WelcomeScreen';

jest.mock('@/lib/secureStorage');

describe('WelcomeScreen', () => {
  it('lets a visitor continue as a guest', async () => {
    useAuthStore.getState().reset();
    await render(<WelcomeScreen />);

    expect(screen.getByRole('header', { name: 'FreshCart' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue as guest' }));
    expect(useAuthStore.getState().isGuest).toBe(true);
  });
});
