import { AuthFlowError, sendSignInCode, verifyEmailCode } from '@freshcart/api';

import { type SignInState, sendCode, signOut, verifyCode } from './actions';

const mockSignOut = jest.fn();
const client = { auth: { signOut: mockSignOut } };
jest.mock('@/lib/supabase/server', () => ({
  createServerSupabase: () => Promise.resolve(client),
}));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  sendSignInCode: jest.fn(),
  verifyEmailCode: jest.fn(),
}));
jest.mock('next/navigation', () => ({
  redirect: jest.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};
const START: SignInState = { step: 'email', email: '', error: null };
const SENT: SignInState = { step: 'code', email: 'nadia@freshcart.test', error: null };

beforeEach(() => jest.clearAllMocks());

describe('sendCode', () => {
  it('sends a code to an existing account and moves to the code step', async () => {
    jest.mocked(sendSignInCode).mockResolvedValue(undefined);
    await expect(sendCode(START, form({ email: ' Nadia@FreshCart.test ' }))).resolves.toEqual(SENT);
    expect(sendSignInCode).toHaveBeenCalledWith(client, 'nadia@freshcart.test');
  });

  it('refuses an invalid email without calling the server', async () => {
    await expect(sendCode(START, form({ email: 'nadia' }))).resolves.toEqual({
      step: 'email',
      email: 'nadia',
      error: 'Enter a valid email address',
    });
    expect(sendSignInCode).not.toHaveBeenCalled();
  });

  it('says when there is no account', async () => {
    jest.mocked(sendSignInCode).mockRejectedValue(new AuthFlowError('no_account'));
    const state = await sendCode(START, form({ email: 'new@freshcart.test' }));
    expect(state).toMatchObject({ step: 'email', error: 'There is no account with this email.' });
  });
});

describe('verifyCode', () => {
  it('signs in and goes where the visitor was going', async () => {
    jest.mocked(verifyEmailCode).mockResolvedValue(undefined);
    await expect(verifyCode(SENT, form({ code: '123456', next: '/orders' }))).rejects.toThrow(
      'redirect /orders',
    );
    expect(verifyEmailCode).toHaveBeenCalledWith(client, 'nadia@freshcart.test', '123456');
  });

  it('never follows a next outside the admin', async () => {
    jest.mocked(verifyEmailCode).mockResolvedValue(undefined);
    await expect(
      verifyCode(SENT, form({ code: '123456', next: 'https://evil.example' })),
    ).rejects.toThrow('redirect /');
  });

  it('asks for six digits before calling the server', async () => {
    await expect(verifyCode(SENT, form({ code: '12' }))).resolves.toMatchObject({
      error: 'Enter the 6-digit code',
    });
    expect(verifyEmailCode).not.toHaveBeenCalled();
  });

  it('says when the code is wrong', async () => {
    jest.mocked(verifyEmailCode).mockRejectedValue(new AuthFlowError('invalid_code'));
    await expect(verifyCode(SENT, form({ code: '000000' }))).resolves.toMatchObject({
      step: 'code',
      error: 'That code is wrong or has expired. Check it, or send a new one.',
    });
  });
});

describe('signOut', () => {
  it('ends this browser session and goes to sign in', async () => {
    await expect(signOut()).rejects.toThrow('redirect /sign-in');
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});
