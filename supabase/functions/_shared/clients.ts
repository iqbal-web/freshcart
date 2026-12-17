/**
 * Clients the Edge Functions share (FC-26). Secrets are read when first needed, not at start,
 * so a function that does not need one (a cash order) still works where it is not set.
 * SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY come from the runtime;
 * STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set with `supabase secrets set` (docs/09).
 */
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

import type { Database } from '@freshcart/types';

export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Supabase as the shopper whose JWT this is: RLS and auth.uid() apply. */
export const userClient = (jwt: string) =>
  createClient<Database>(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** Supabase as the service role, for the payment functions only it may call (0011). */
export const serviceClient = () =>
  createClient<Database>(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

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
