/**
 * POST /functions/v1/stripe-webhook (FC-26, docs/04). Stripe signs each event; one that does
 * not verify is refused with 400. Two kinds are acted on, through `record_payment` (0011):
 *
 *   payment_intent.succeeded       the order moves to paid, once; if it was cancelled while
 *                                  unpaid, the money is refunded and the refund recorded
 *   payment_intent.payment_failed  the payment is marked failed; the shopper may try again
 *
 * Anything else is acknowledged and ignored. Stripe repeats an event until it gets a 2xx, and
 * may send one twice, so every step is safe to repeat; a failure here answers 500 so Stripe
 * tries again later (ADR-038). The verification, database and Stripe calls are injected so the
 * handler is tested without them.
 */

/** The parts of a Stripe event this function reads. */
export type StripeEvent = {
  id: string;
  type: string;
  data: { object: { id: string } };
};

/** What record_payment says happened (0011). */
export type Outcome = 'paid' | 'failed' | 'late' | 'refunded' | 'already' | 'unknown';

export type Deps = {
  /** Checks the Stripe-Signature header and returns the event; throws when it does not match. */
  verify(payload: string, signature: string): Promise<StripeEvent>;
  record(intentId: string, status: 'succeeded' | 'failed' | 'refunded'): Promise<Outcome>;
  /** Refunds the whole payment; repeat-safe (idempotency key per intent). */
  refund(intentId: string): Promise<void>;
};

const json = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export function createHandler({
  verify,
  record,
  refund,
}: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== 'POST') return json(405, { error: 'Use POST' });

    const signature = req.headers.get('Stripe-Signature');
    if (!signature) return json(400, { error: 'Missing Stripe-Signature' });

    // The signature covers the raw body, so it is read as text, not parsed first.
    const payload = await req.text();
    let event: StripeEvent;
    try {
      event = await verify(payload, signature);
    } catch {
      return json(400, { error: 'Signature does not match' });
    }

    const intentId = event.data.object.id;
    try {
      let outcome: Outcome | 'ignored' = 'ignored';
      if (event.type === 'payment_intent.succeeded') {
        outcome = await record(intentId, 'succeeded');
        if (outcome === 'late') {
          await refund(intentId);
          outcome = await record(intentId, 'refunded');
        }
      } else if (event.type === 'payment_intent.payment_failed') {
        outcome = await record(intentId, 'failed');
      }
      if (outcome === 'unknown') console.warn('no payment for intent', intentId, event.id);
      return json(200, { received: true, outcome });
    } catch (cause) {
      console.error('stripe event not applied; Stripe will retry', event.id, cause);
      return json(500, { error: 'Not applied' });
    }
  };
}
