/**
 * Paying for a placed card order with Stripe PaymentSheet (FC-26, US-32). The sheet collects
 * the card and confirms the PaymentIntent the server made; the order becomes paid when Stripe
 * tells the server (stripe-webhook), never because the app says so (ADR-038).
 */
import { PaymentSheetError } from '@stripe/stripe-react-native';

import type { useStripe } from '@stripe/stripe-react-native';

/** How the sheet ended: paid, closed by the shopper, or failed (declined, no network…). */
export type CardOutcome = 'paid' | 'closed' | 'failed';

type Sheet = Pick<ReturnType<typeof useStripe>, 'initPaymentSheet' | 'presentPaymentSheet'>;

/** Opens PaymentSheet for the order's PaymentIntent and says how it ended. */
export async function payWithSheet(
  sheet: Sheet,
  clientSecret: string,
  returnURL: string,
): Promise<CardOutcome> {
  const ready = await sheet.initPaymentSheet({
    merchantDisplayName: 'FreshCart',
    paymentIntentClientSecret: clientSecret,
    returnURL,
  });
  if (ready.error) return 'failed';
  const { error } = await sheet.presentPaymentSheet();
  if (!error) return 'paid';
  return error.code === PaymentSheetError.Canceled ? 'closed' : 'failed';
}
