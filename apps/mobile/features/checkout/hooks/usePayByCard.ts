/** Opens PaymentSheet for a placed card order (FC-26); see `payWithSheet`. */
import { useStripe } from '@stripe/stripe-react-native';
import { useCallback } from 'react';

import { type CardOutcome, payWithSheet } from '../logic/payment';

import { stripeReturnUrl } from '@/lib/stripe';

export function usePayByCard(): (clientSecret: string) => Promise<CardOutcome> {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  return useCallback(
    (clientSecret) =>
      payWithSheet({ initPaymentSheet, presentPaymentSheet }, clientSecret, stripeReturnUrl()),
    [initPaymentSheet, presentPaymentSheet],
  );
}
