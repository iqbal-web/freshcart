import { VALIDATION_MESSAGES } from '@freshcart/types';

import { authErrorMessage, firstName, validationMessage, welcomeMessage } from './messages';

import i18n from '@/lib/i18n';

afterEach(() => i18n.changeLanguage('en'));

describe('auth messages', () => {
  it('greets a new account by first name (US-A5)', () => {
    expect(firstName('  Riya   Sen ')).toBe('Riya');
    expect(welcomeMessage('Riya Sen')).toBe('Welcome to FreshCart, Riya');
    expect(welcomeMessage(undefined)).toBe('Welcome to FreshCart');
    expect(welcomeMessage('   ')).toBe('Welcome to FreshCart');
  });

  it('has a message for every error code', () => {
    for (const code of [
      'no_account',
      'invalid_code',
      'rate_limited',
      'invalid_email',
      'network',
      'unknown',
    ] as const) {
      expect(authErrorMessage(code)).toMatch(/\w/);
    }
  });

  it('translates the shared form errors and passes others through', async () => {
    expect(validationMessage(VALIDATION_MESSAGES.fullName)).toBe('Enter your full name');
    expect(validationMessage('Something new')).toBe('Something new');
    expect(validationMessage(undefined)).toBeUndefined();
    await i18n.changeLanguage('bn');
    expect(validationMessage(VALIDATION_MESSAGES.fullName)).toBe('আপনার পুরো নাম দিন');
    expect(authErrorMessage('network')).toBe('সংযোগ নেই। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
    expect(welcomeMessage('Riya Sen')).toBe('FreshCart-এ স্বাগতম, Riya');
  });

  it('has a Bangla message for every shared form error', async () => {
    await i18n.changeLanguage('bn');
    for (const message of Object.values(VALIDATION_MESSAGES)) {
      expect(validationMessage(message)).not.toBe(message);
    }
  });
});
