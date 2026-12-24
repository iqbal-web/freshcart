/**
 * Entry point of the stripe-webhook Edge Function (FC-26). Deployed with --no-verify-jwt:
 * Stripe sends no Supabase JWT; it signs the request with STRIPE_WEBHOOK_SECRET instead, which
 * the handler checks before anything else. Writes go through record_payment as the service
 * role (0011).
 */
import { env, serviceClient } from '../_shared/clients.ts';
import { stripeClient, verifyStripeEvent } from '../_shared/stripe.ts';

import { createHandler, type Outcome, type StripeEvent } from './handler.ts';

Deno.serve(
  createHandler({
    verify: async (payload, signature) =>
      (await verifyStripeEvent(
        stripeClient(),
        payload,
        signature,
        env('STRIPE_WEBHOOK_SECRET'),
      )) as unknown as StripeEvent,
    record: async (intentId, status) => {
      const { data, error } = await serviceClient().rpc('record_payment', {
        p_intent: intentId,
        p_status: status,
      });
      if (error) throw error;
      return data as Outcome;
    },
    refund: async (intentId) => {
      await stripeClient().refunds.create(
        { payment_intent: intentId },
        { idempotencyKey: `refund-${intentId}` },
      );
    },
  }),
);
