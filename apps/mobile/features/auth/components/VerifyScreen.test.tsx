import { AuthFlowError, sendSignInCode, verifyEmailCode } from '@freshcart/api';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { VerifyScreen } from './VerifyScreen';

import { useToastStore } from '@/features/feedback/toastStore';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
const mockRedirect = jest.fn((_props: { href: string }) => null);
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Redirect: (props: { href: string }) => mockRedirect(props),
}));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  sendSignInCode: jest.fn(),
  verifyEmailCode: jest.fn(),
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');

const verify = jest.mocked(verifyEmailCode);
const resend = jest.mocked(sendSignInCode);
const codeField = () => screen.getByLabelText('6-digit code');
const toasts = () => useToastStore.getState().queue.map((t) => t.message);

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ queue: [] });
  useAuthStore.getState().reset();
  useAuthStore
    .getState()
    .startVerification({ email: 'riya@example.com', mode: 'signUp', fullName: 'Riya Sen' });
});

describe('VerifyScreen', () => {
  it('says where the code went', async () => {
    await render(<VerifyScreen />);
    expect(
      screen.getByText('Enter the 6-digit code we sent to riya@example.com.'),
    ).toBeOnTheScreen();
  });

  it('verifies on the sixth digit and greets a new account by first name (US-A5)', async () => {
    verify.mockResolvedValue();
    await render(<VerifyScreen />);
    await fireEvent.changeText(codeField(), '482913');

    await waitFor(() => expect(verify).toHaveBeenCalledWith({}, 'riya@example.com', '482913'));
    await waitFor(() => expect(toasts()).toEqual(['Welcome to FreshCart, Riya']));
  });

  it('does not greet on plain sign in', async () => {
    verify.mockResolvedValue();
    useAuthStore.getState().startVerification({ email: 'riya@example.com', mode: 'signIn' });
    await render(<VerifyScreen />);
    await fireEvent.changeText(codeField(), '482913');

    await waitFor(() => expect(verify).toHaveBeenCalled());
    expect(toasts()).toEqual([]);
  });

  it('clears the boxes and shows an error for a wrong code (US-A4)', async () => {
    verify.mockRejectedValue(new AuthFlowError('invalid_code'));
    await render(<VerifyScreen />);
    await fireEvent.changeText(codeField(), '000000');

    expect(
      await screen.findByText('That code is not right or has expired. Try again.'),
    ).toBeOnTheScreen();
    expect(codeField().props.value).toBe('');
  });

  it('unlocks Resend after 30 s and sends a new code', async () => {
    jest.useFakeTimers();
    try {
      resend.mockResolvedValue();
      await render(<VerifyScreen />);
      expect(screen.getByText('Resend code in 30 s')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Resend code' })).toBeNull();

      await act(() => jest.advanceTimersByTime(30_000));
      await fireEvent.press(screen.getByRole('button', { name: 'Resend code' }));

      expect(resend).toHaveBeenCalledWith({}, 'riya@example.com');
      expect(await screen.findByText('Resend code in 30 s')).toBeOnTheScreen();
      expect(toasts()).toEqual(['We sent you a new code']);
    } finally {
      jest.useRealTimers();
    }
  });

  it('goes back to change the email', async () => {
    await render(<VerifyScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Use a different email' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('sends the user to sign in when there is no pending email', async () => {
    useAuthStore.getState().reset();
    await render(<VerifyScreen />);
    expect(mockRedirect).toHaveBeenCalledWith({ href: '/sign-in' });
  });
});
