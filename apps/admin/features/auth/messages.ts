/** What the sign-in form says when something goes wrong (FC-34). The admin is English only. */
import type { AuthErrorCode } from '@freshcart/api';

export const AUTH_MESSAGES: Record<AuthErrorCode, string> = {
  no_account: 'There is no account with this email.',
  invalid_code: 'That code is wrong or has expired. Check it, or send a new one.',
  rate_limited: 'Too many attempts. Wait a minute, then try again.',
  invalid_email: 'Enter a valid email address',
  network: 'Could not reach the server. Check your connection and try again.',
  unknown: 'Something went wrong. Try again.',
};
