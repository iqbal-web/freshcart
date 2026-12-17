import { sendSignUpCode } from '@freshcart/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAuthStore } from '../store';

import { SignUpScreen } from './SignUpScreen';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
let mockParams: { email?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  sendSignUpCode: jest.fn(),
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');

const send = jest.mocked(sendSignUpCode);
const submit = () => fireEvent.press(screen.getByRole('button', { name: 'Create account' }));

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  useAuthStore.getState().reset();
});

describe('SignUpScreen', () => {
  it('shows every error inline on submit (US-A2)', async () => {
    await render(<SignUpScreen />);
    // No errors before the first submit.
    expect(screen.queryByText('Enter your full name')).toBeNull();

    await submit();

    expect(await screen.findByText('Enter your full name')).toBeOnTheScreen();
    expect(screen.getByText('Enter a valid email address')).toBeOnTheScreen();
    expect(screen.getByText('Accept the terms to continue')).toBeOnTheScreen();
    // Phone is optional.
    expect(screen.queryByText('Enter a valid phone number')).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });

  it('clears an error as soon as the field is fixed', async () => {
    await render(<SignUpScreen />);
    await submit();
    await screen.findByText('Enter your full name');

    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Riya Sen');
    await waitFor(() => expect(screen.queryByText('Enter your full name')).toBeNull());
  });

  it('sends the code with the cleaned-up form and opens verify', async () => {
    send.mockResolvedValue();
    await render(<SignUpScreen />);
    await fireEvent.changeText(screen.getByLabelText('Full name'), ' Riya Sen ');
    await fireEvent.changeText(screen.getByLabelText('Email'), 'Riya@Example.com');
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'I agree to the Terms of Service and Privacy Policy' }),
    );
    await submit();

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/verify'));
    expect(send).toHaveBeenCalledWith(
      {},
      { fullName: 'Riya Sen', email: 'riya@example.com', phone: undefined, acceptTerms: true },
    );
    expect(useAuthStore.getState().pending).toEqual({
      email: 'riya@example.com',
      mode: 'signUp',
      fullName: 'Riya Sen',
    });
  });

  it('starts with the email sign in could not find', async () => {
    mockParams = { email: 'new@example.com' };
    await render(<SignUpScreen />);
    expect(screen.getByLabelText('Email').props.value).toBe('new@example.com');
  });
});
