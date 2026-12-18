import { act, fireEvent, render, screen } from '@testing-library/react';

import { type SignInState, sendCode, verifyCode } from '../actions';

import { SignInForm } from './SignInForm';

jest.mock('../actions', () => ({ sendCode: jest.fn(), verifyCode: jest.fn() }));

const SENT: SignInState = { step: 'code', email: 'nadia@freshcart.test', error: null };

beforeEach(() => jest.clearAllMocks());

async function submit(button: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: button }));
  });
}

describe('SignInForm', () => {
  it('asks for the email, then the code sent to it', async () => {
    jest.mocked(sendCode).mockResolvedValue(SENT);
    render(<SignInForm next="/orders" />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'nadia@freshcart.test' } });
    await submit('Send code');

    expect(sendCode).toHaveBeenCalledTimes(1);
    expect(jest.mocked(sendCode).mock.calls[0]?.[1].get('email')).toBe('nadia@freshcart.test');
    expect(await screen.findByLabelText('Code')).toBeInTheDocument();
    expect(screen.getByText('nadia@freshcart.test')).toBeInTheDocument();
  });

  it('announces an error next to its field', async () => {
    jest
      .mocked(sendCode)
      .mockResolvedValue({ step: 'email', email: 'x', error: 'Enter a valid email address' });
    render(<SignInForm next="/" />);
    await submit('Send code');
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('sends the code with where to go next', async () => {
    jest.mocked(sendCode).mockResolvedValue(SENT);
    jest.mocked(verifyCode).mockResolvedValue({ ...SENT, error: 'That code is wrong' });
    render(<SignInForm next="/orders" />);
    await submit('Send code');
    fireEvent.change(await screen.findByLabelText('Code'), { target: { value: '000000' } });
    await submit('Sign in');

    const sent = jest.mocked(verifyCode).mock.calls[0]?.[1];
    expect(sent?.get('code')).toBe('000000');
    expect(sent?.get('next')).toBe('/orders');
    expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong');
  });
});
