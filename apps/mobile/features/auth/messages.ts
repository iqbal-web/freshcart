/** Words for the auth screens that come from codes rather than from the screen itself. */
import { VALIDATION_MESSAGES, type ValidationMessageKey } from '@freshcart/types';

import type { AuthErrorCode } from '@freshcart/api';

import i18n from '@/lib/i18n';

export const RESEND_SECONDS = 30;

export function authErrorMessage(code: AuthErrorCode): string {
  return i18n.t(`auth.errors.${code}`);
}

const VALIDATION_KEYS = new Map(
  Object.entries(VALIDATION_MESSAGES).map(([key, message]) => [
    message as string,
    key as ValidationMessageKey,
  ]),
);

/**
 * The shared zod schemas word their errors in English (admin shows them as is). This shows the
 * translation of a known one, and any other message unchanged.
 */
export function validationMessage(message: string | undefined): string | undefined {
  if (message === undefined) return undefined;
  const key = VALIDATION_KEYS.get(message);
  return key ? i18n.t(`validation.${key}`) : message;
}

/** "Riya Sen" → "Riya", for the welcome toast (US-A5). */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

export function welcomeMessage(fullName: string | undefined): string {
  const name = fullName ? firstName(fullName) : '';
  return name ? i18n.t('auth.welcomeToast', { name }) : i18n.t('auth.welcomeToastNoName');
}
