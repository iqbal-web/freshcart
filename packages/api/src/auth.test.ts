import {
  AuthFlowError,
  sendSignInCode,
  sendSignUpCode,
  toAuthErrorCode,
  verifyEmailCode,
} from './auth';

import type { FreshCartClient } from './supabase';

type AuthResult = { error: { code?: string; status?: number; name?: string } | null };

function fakeClient(result: AuthResult = { error: null }) {
  const signInWithOtp = jest.fn().mockResolvedValue(result);
  const verifyOtp = jest.fn().mockResolvedValue(result);
  const client = { auth: { signInWithOtp, verifyOtp } } as unknown as FreshCartClient;
  return { client, signInWithOtp, verifyOtp };
}

describe('toAuthErrorCode', () => {
  it.each([
    [{ code: 'otp_disabled' }, 'no_account'],
    [{ code: 'user_not_found' }, 'no_account'],
    [{ code: 'otp_expired' }, 'invalid_code'],
    [{ code: 'over_email_send_rate_limit' }, 'rate_limited'],
    [{ status: 429 }, 'rate_limited'],
    [{ code: 'email_address_invalid' }, 'invalid_email'],
    [{ name: 'AuthRetryableFetchError', status: 0 }, 'network'],
    [{ code: 'something_new', status: 500 }, 'unknown'],
  ])('maps %j to %s', (error, code) => {
    expect(toAuthErrorCode(error)).toBe(code);
  });
});

describe('sendSignInCode', () => {
  it('never creates an account', async () => {
    const { client, signInWithOtp } = fakeClient();
    await sendSignInCode(client, 'riya@example.com');
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'riya@example.com',
      options: { shouldCreateUser: false },
    });
  });

  it('throws no_account for an unknown email', async () => {
    const { client } = fakeClient({ error: { code: 'otp_disabled', status: 422 } });
    await expect(sendSignInCode(client, 'nobody@example.com')).rejects.toEqual(
      new AuthFlowError('no_account'),
    );
  });
});

describe('sendSignUpCode', () => {
  const NOW = new Date('2026-12-17T10:00:00.000Z');

  it('sends name and phone as metadata for the signup trigger', async () => {
    const { client, signInWithOtp } = fakeClient();
    await sendSignUpCode(
      client,
      {
        fullName: 'Riya Sen',
        email: 'riya@example.com',
        phone: '+8801711000000',
        acceptTerms: true,
      },
      NOW,
    );
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'riya@example.com',
      options: {
        shouldCreateUser: true,
        data: {
          full_name: 'Riya Sen',
          phone: '+8801711000000',
          terms_accepted_at: '2026-12-17T10:00:00.000Z',
        },
      },
    });
  });

  it('leaves phone out when it was not given', async () => {
    const { client, signInWithOtp } = fakeClient();
    await sendSignUpCode(
      client,
      {
        fullName: 'Riya Sen',
        email: 'riya@example.com',
        acceptTerms: true,
      },
      NOW,
    );
    expect(signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          shouldCreateUser: true,
          data: { full_name: 'Riya Sen', terms_accepted_at: '2026-12-17T10:00:00.000Z' },
        },
      }),
    );
  });
});

describe('verifyEmailCode', () => {
  it('verifies an email code', async () => {
    const { client, verifyOtp } = fakeClient();
    await verifyEmailCode(client, 'riya@example.com', '123456');
    expect(verifyOtp).toHaveBeenCalledWith({
      email: 'riya@example.com',
      token: '123456',
      type: 'email',
    });
  });

  it('throws invalid_code for a wrong or expired code', async () => {
    const { client } = fakeClient({ error: { code: 'otp_expired', status: 403 } });
    const error = await verifyEmailCode(client, 'riya@example.com', '000000').catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(AuthFlowError);
    expect((error as AuthFlowError).code).toBe('invalid_code');
  });
});
