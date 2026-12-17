import { authErrorMessage, firstName, welcomeMessage } from './messages';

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
});
