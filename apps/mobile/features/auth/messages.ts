/**
 * Words for the auth screens. English until i18n lands (FC-21), kept in one place so FC-21
 * swaps this file for translation keys.
 */
import type { AuthErrorCode } from '@freshcart/api';

export const RESEND_SECONDS = 30;

const ERRORS: Record<AuthErrorCode, string> = {
  no_account: 'There is no account for this email yet.',
  invalid_code: 'That code is not right or has expired. Try again.',
  // Supabase limits codes per hour as well as per minute, so no promise of how long.
  rate_limited: 'Too many codes or attempts for now. Try again later.',
  invalid_email: 'Enter a valid email address',
  network: 'No connection. Check your internet and try again.',
  unknown: 'Something went wrong. Try again.',
};

export function authErrorMessage(code: AuthErrorCode): string {
  return ERRORS[code];
}

/** "Riya Sen" → "Riya", for the welcome toast (US-A5). */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

export function welcomeMessage(fullName: string | undefined): string {
  const name = fullName ? firstName(fullName) : '';
  return name ? `Welcome to FreshCart, ${name}` : 'Welcome to FreshCart';
}
