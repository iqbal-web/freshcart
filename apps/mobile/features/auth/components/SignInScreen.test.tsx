import { AuthFlowError, sendSignInCode } from '@freshcart/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { SignInScreen } from './SignInScreen';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  sendSignInCode: jest.fn(),
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');

const send = jest.mocked(sendSignInCode);
const sendButton = () => screen.getByRole('button', { name: 'Send code' });

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().reset();
});

describe('SignInScreen', () => {
  it('keeps Send code disabled until the email is valid (US-A3)', async () => {
    await render(<SignInScreen />);
    expect(sendButton()).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Email'), 'riya@');
    await waitFor(() => expect(sendButton()).toBeDisabled());

    await fireEvent.changeText(screen.getByLabelText('Email'), 'Riya@Example.com');
    await waitFor(() => expect(sendButton()).toBeEnabled());
  });

  it('sends a code and opens verify', async () => {
    send.mockResolvedValue();
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), ' Riya@Example.com ');
    await waitFor(() => expect(sendButton()).toBeEnabled());
    await fireEvent.press(sendButton());

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/verify'));
    expect(send).toHaveBeenCalledWith({}, 'riya@example.com');
    expect(useAuthStore.getState().pending).toEqual({ email: 'riya@example.com', mode: 'signIn' });
  });

  it('offers to create an account for an unknown email', async () => {
    send.mockRejectedValue(new AuthFlowError('no_account'));
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'new@example.com');
    await waitFor(() => expect(sendButton()).toBeEnabled());
    await fireEvent.press(sendButton());

    expect(await screen.findByText('There is no account for this email yet.')).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create an account with this email' }),
    );
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/sign-up',
      params: { email: 'new@example.com' },
    });
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('shows the Google placeholder disabled (US-A7)', async () => {
    await render(<SignInScreen />);
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
  });

  it('lets a rate-limited shopper type a code they already have', async () => {
    send.mockRejectedValue(new AuthFlowError('rate_limited'));
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), ' Riya@Example.com ');
    await waitFor(() => expect(sendButton()).toBeEnabled());
    await fireEvent.press(sendButton());

    expect(
      await screen.findByText('Too many codes or attempts for now. Try again later.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Enter a code you already have' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/verify');
    expect(useAuthStore.getState().pending).toEqual({ email: 'riya@example.com', mode: 'signIn' });
  });
});
