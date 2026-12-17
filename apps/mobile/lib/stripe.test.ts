import { cardPaymentsEnabled } from './stripe';

describe('cardPaymentsEnabled (FC-26)', () => {
  it('needs a publishable key', () => {
    expect(cardPaymentsEnabled('pk_test_51abcDEF')).toBe(true);
    expect(cardPaymentsEnabled('')).toBe(false);
  });

  it('never takes a secret key for a publishable one', () => {
    expect(cardPaymentsEnabled('sk_test_51abcDEF')).toBe(false);
  });
});
