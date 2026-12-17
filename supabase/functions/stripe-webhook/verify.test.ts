import { assertEquals, assertRejects } from '@std/assert';
import Stripe from 'stripe';

import { stripeCrypto, verifyStripeEvent } from '../_shared/clients.ts';

// A made-up key: signing and checking happen locally, nothing reaches Stripe.
const stripe = new Stripe('sk_test_not_a_real_key', {
  httpClient: Stripe.createFetchHttpClient(),
});
const SECRET = 'whsec_test_secret';
const payload = JSON.stringify({
  id: 'evt_1',
  object: 'event',
  type: 'payment_intent.succeeded',
  data: { object: { id: 'pi_1', object: 'payment_intent' } },
});
const sign = (body: string, secret = SECRET) =>
  stripe.webhooks.generateTestHeaderStringAsync({
    payload: body,
    secret,
    cryptoProvider: stripeCrypto,
  });

Deno.test('accepts an event signed with the webhook secret, using Web Crypto', async () => {
  const event = await verifyStripeEvent(stripe, payload, await sign(payload), SECRET);
  assertEquals(event.type, 'payment_intent.succeeded');
});

Deno.test('refuses a changed body or another secret', async () => {
  const header = await sign(payload);
  await assertRejects(() =>
    verifyStripeEvent(stripe, payload.replace('pi_1', 'pi_2'), header, SECRET),
  );
  await assertRejects(async () =>
    verifyStripeEvent(stripe, payload, await sign(payload, 'whsec_other'), SECRET),
  );
});
