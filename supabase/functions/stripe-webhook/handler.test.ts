import { assertEquals } from '@std/assert';

import { createHandler, type Deps, type Outcome, type StripeEvent } from './handler.ts';

const event = (type: string, id = 'pi_1'): StripeEvent => ({
  id: 'evt_1',
  type,
  data: { object: { id } },
});

type Call = [string, ...unknown[]];

/** A handler whose verify returns `stripeEvent` and record answers from `outcomes` in turn. */
function setup(stripeEvent: StripeEvent | Error, outcomes: Outcome[] = [], refundFails = false) {
  const calls: Call[] = [];
  const deps: Deps = {
    verify: (payload, signature) => {
      calls.push(['verify', payload, signature]);
      return stripeEvent instanceof Error
        ? Promise.reject(stripeEvent)
        : Promise.resolve(stripeEvent);
    },
    record: (intentId, status) => {
      calls.push(['record', intentId, status]);
      const next = outcomes.shift();
      return next ? Promise.resolve(next) : Promise.reject(new Error('database down'));
    },
    refund: (intentId) => {
      calls.push(['refund', intentId]);
      return refundFails ? Promise.reject(new Error('stripe down')) : Promise.resolve();
    },
  };
  return { handler: createHandler(deps), calls };
}

const post = (body = '{"id":"evt_1"}', signature: string | null = 't=1,v1=abc') =>
  new Request('http://localhost/stripe-webhook', {
    method: 'POST',
    headers: signature ? { 'Stripe-Signature': signature } : {},
    body,
  });

async function send(handler: (r: Request) => Promise<Response>, req: Request) {
  const res = await handler(req);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

/** Runs `fn` with console.error and console.warn silenced. */
async function quietly<T>(fn: () => Promise<T>): Promise<T> {
  const { error, warn } = console;
  console.error = () => undefined;
  console.warn = () => undefined;
  try {
    return await fn();
  } finally {
    console.error = error;
    console.warn = warn;
  }
}

Deno.test('pays the order when the payment succeeds, checking the raw body', async () => {
  const { handler, calls } = setup(event('payment_intent.succeeded'), ['paid']);
  assertEquals(await send(handler, post('{"raw":true}')), {
    status: 200,
    body: { received: true, outcome: 'paid' },
  });
  assertEquals(calls, [
    ['verify', '{"raw":true}', 't=1,v1=abc'],
    ['record', 'pi_1', 'succeeded'],
  ]);
});

Deno.test('acknowledges an event Stripe repeats without doing it again', async () => {
  const { handler, calls } = setup(event('payment_intent.succeeded'), ['already']);
  assertEquals((await send(handler, post())).body, { received: true, outcome: 'already' });
  assertEquals(
    calls.filter(([name]) => name === 'refund'),
    [],
  );
});

Deno.test('refunds money that arrives for a cancelled order, then records it', async () => {
  const { handler, calls } = setup(event('payment_intent.succeeded'), ['late', 'refunded']);
  assertEquals((await send(handler, post())).body, { received: true, outcome: 'refunded' });
  assertEquals(calls.slice(1), [
    ['record', 'pi_1', 'succeeded'],
    ['refund', 'pi_1'],
    ['record', 'pi_1', 'refunded'],
  ]);
});

Deno.test('asks Stripe to retry when the refund fails', async () => {
  const { handler } = setup(event('payment_intent.succeeded'), ['late'], true);
  assertEquals((await quietly(() => send(handler, post()))).status, 500);
});

Deno.test('records a failed payment', async () => {
  const { handler, calls } = setup(event('payment_intent.payment_failed'), ['failed']);
  assertEquals((await send(handler, post())).body, { received: true, outcome: 'failed' });
  assertEquals(calls[1], ['record', 'pi_1', 'failed']);
});

Deno.test('ignores other events', async () => {
  const { handler, calls } = setup(event('charge.updated', 'ch_1'));
  assertEquals((await send(handler, post())).body, { received: true, outcome: 'ignored' });
  assertEquals(calls.length, 1);
});

Deno.test('acknowledges a payment that is not ours', async () => {
  const { handler } = setup(event('payment_intent.succeeded'), ['unknown']);
  assertEquals((await quietly(() => send(handler, post()))).body, {
    received: true,
    outcome: 'unknown',
  });
});

Deno.test('refuses a missing or wrong signature before touching anything', async () => {
  const missing = setup(event('payment_intent.succeeded'), ['paid']);
  assertEquals((await send(missing.handler, post(undefined, null))).status, 400);
  assertEquals(missing.calls, []);

  const wrong = setup(new Error('No signatures found'), ['paid']);
  assertEquals((await send(wrong.handler, post())).status, 400);
  assertEquals(wrong.calls.length, 1);
});

Deno.test('asks Stripe to retry when the database cannot be reached', async () => {
  const { handler } = setup(event('payment_intent.succeeded'), []);
  assertEquals((await quietly(() => send(handler, post()))).status, 500);
});

Deno.test('refuses other methods', async () => {
  const { handler } = setup(event('payment_intent.succeeded'));
  const res = await send(handler, new Request('http://localhost/stripe-webhook'));
  assertEquals(res.status, 405);
});
