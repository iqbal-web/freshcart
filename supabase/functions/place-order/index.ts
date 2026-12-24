/**
 * Entry point of the place-order Edge Function (FC-25, FC-26). The gateway has already checked
 * the JWT (verify_jwt); the order is placed as that shopper, so RLS and auth.uid() apply. A card
 * order's PaymentIntent is made with Stripe's idempotency key set to the order id, so a
 * repeated request gets the same intent back, and recorded with the service role (0011); an
 * order cancelled as unpaid is refused there (0012).
 */
import { serviceClient, userClient } from '../_shared/clients.ts';
import { stripeClient } from '../_shared/stripe.ts';

import { createHandler, OrderCancelledError, type RpcResult } from './handler.ts';

Deno.serve(
  createHandler({
    placeOrder: async (jwt, args): Promise<RpcResult> => {
      const { data, error } = await userClient(jwt).rpc('place_order', args);
      return { data, error };
    },
    payByCard: async ({ orderId, orderNumber, totalCents }) => {
      const intent = await stripeClient().paymentIntents.create(
        {
          amount: totalCents,
          currency: 'usd',
          // Cards only: PaymentSheet takes them in the app, 3-D Secure included.
          payment_method_types: ['card'],
          description: `FreshCart ${orderNumber}`,
          metadata: { order_id: orderId, order_number: orderNumber },
        },
        { idempotencyKey: `order-${orderId}` },
      );
      const { error } = await serviceClient().rpc('attach_payment', {
        p_order: orderId,
        p_intent: intent.id,
        p_amount: totalCents,
      });
      if (error?.message === 'order_cancelled') throw new OrderCancelledError();
      if (error) throw error;
      // A repeat after the shopper already paid: nothing left to pay.
      return intent.status === 'succeeded' ? null : intent.client_secret;
    },
  }),
);
