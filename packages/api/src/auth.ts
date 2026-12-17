/**
 * Passwordless email auth (FC-13, docs/01 US-A2 to US-A4). Sign up and sign in both send a
 * 6-digit code; verifying it creates the session. Supabase errors are mapped to a small set of
 * codes the screens turn into messages.
 */
import type { OtpCode, SignUpForm } from '@freshcart/types';

import type { FreshCartClient } from './supabase';

export type AuthErrorCode =
  /** Sign in with an email that has no account. */
  | 'no_account'
  /** Wrong or expired code. */
  | 'invalid_code'
  /** Too many emails or attempts; try again later. */
  | 'rate_limited'
  | 'invalid_email'
  | 'network'
  | 'unknown';

export class AuthFlowError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    cause?: unknown,
  ) {
    super(code, { cause });
    this.name = 'AuthFlowError';
  }
}

type SupabaseAuthError = {
  code?: string | undefined;
  status?: number | undefined;
  name?: string | undefined;
};

/** Maps a Supabase Auth error to our codes. Exported for tests. */
export function toAuthErrorCode(error: SupabaseAuthError): AuthErrorCode {
  switch (error.code) {
    // shouldCreateUser: false and the email is unknown
    case 'otp_disabled':
    case 'signup_disabled':
    case 'user_not_found':
      return 'no_account';
    case 'otp_expired':
      return 'invalid_code';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'rate_limited';
    case 'email_address_invalid':
      return 'invalid_email';
  }
  if (error.status === 429) return 'rate_limited';
  // supabase-js reports fetch failures as AuthRetryableFetchError with status 0
  if (error.name === 'AuthRetryableFetchError') return 'network';
  return 'unknown';
}

function fail(error: SupabaseAuthError | null): void {
  if (error) throw new AuthFlowError(toAuthErrorCode(error), error);
}

/** Sign in (US-A3): sends a code only to an existing account. */
export async function sendSignInCode(client: FreshCartClient, email: string): Promise<void> {
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  fail(error);
}

/**
 * Sign up (US-A2): creates the account if needed and sends a code. Name and phone travel as
 * user metadata; the signup trigger copies them into the profile (migration 0005). The time
 * the terms were accepted stays in the auth user's metadata as the consent record.
 */
export async function sendSignUpCode(
  client: FreshCartClient,
  form: SignUpForm,
  now: Date = new Date(),
): Promise<void> {
  const { error } = await client.auth.signInWithOtp({
    email: form.email,
    options: {
      shouldCreateUser: true,
      data: {
        full_name: form.fullName,
        ...(form.phone ? { phone: form.phone } : {}),
        terms_accepted_at: now.toISOString(),
      },
    },
  });
  fail(error);
}

/** Verify (US-A4): exchanges the emailed code for a session. */
export async function verifyEmailCode(
  client: FreshCartClient,
  email: string,
  token: OtpCode,
): Promise<void> {
  const { error } = await client.auth.verifyOtp({ email, token, type: 'email' });
  fail(error);
}
