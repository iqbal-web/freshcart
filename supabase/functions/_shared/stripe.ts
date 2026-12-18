/**
 * Stripe for the payment functions (FC-26, ADR-038). STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET
 * are set with `supabase secrets set` (docs/09) and read when first needed.
 */
import Stripe from 'stripe';

import { env } from './clients.ts';

/** Stripe in test mode over fetch, which the Edge runtime has. */
export const stripeClient = () =>
  new Stripe(env('STRIPE_SECRET_KEY'), { httpClient: Stripe.createFetchHttpClient() });

/** Web Crypto for checking webhook signatures (the runtime has no Node crypto). */
export const stripeCrypto = Stripe.createSubtleCryptoProvider();

/** The event in a webhook request, if its Stripe-Signature matches `secret`; throws otherwise. */
export const verifyStripeEvent = (
  stripe: Stripe,
  payload: string,
  signature: string,
  secret: string,
): Promise<Stripe.Event> =>
  stripe.webhooks.constructEventAsync(payload, signature, secret, undefined, stripeCrypto);
