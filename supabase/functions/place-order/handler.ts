/**
 * POST /functions/v1/place-order (FC-25, FC-26, docs/04). Checks the body with the shared
 * `PlaceOrderInput` schema, calls `place_order` with the shopper's own JWT, and turns its
 * errors into the documented statuses and bodies (`PlaceOrderError`):
 *
 *   200 PlaceOrderResult · 400 validation · 401 not_authenticated
 *   409 cart_empty, address_invalid, out_of_stock (with items), slot_unavailable,
 *       coupon_invalid, order_expired · 500 unknown · 502 payment_unavailable
 *
 * A card order then gets its Stripe PaymentIntent, and the answer carries its client secret
 * for PaymentSheet (ADR-038). If Stripe cannot be reached the order stays unpaid: the same
 * request again returns it and tries the payment again. Unpaid orders are cancelled after 30
 * minutes; asked again after that, the order takes no payment and the answer is order_expired. The database and Stripe calls are injected so the handler is tested without them.
 */
import { PlaceOrderInput } from '@freshcart/types';

import type { PlaceOrderError, PlaceOrderResult } from '@freshcart/types';

export type PlaceOrderArgs = {
  p_address_id: string;
  p_slot_id: string;
  p_pay: 'card' | 'cash';
  p_request_id: string;
  p_coupon?: string;
};

type Row = { order_id: string; order_number: string; total_cents: number };

/** What supabase-js returns for an RPC; `message` is place_order's error code. */
export type RpcResult = {
  data: Row[] | null;
  error: { message: string; details?: string | null; code?: string } | null;
};

/** Calls place_order as the shopper whose JWT this is. */
export type PlaceOrderRpc = (jwt: string, args: PlaceOrderArgs) => Promise<RpcResult>;

/** A placed card order, as the payment needs it. */
export type CardOrder = { orderId: string; orderNumber: string; totalCents: number };

/**
 * Makes (or finds again) the order's PaymentIntent and returns its client secret, or null when
 * it is already paid. Throws when Stripe or the database cannot be reached.
 */
export type PayByCard = (order: CardOrder) => Promise<string | null>;

export type Deps = { placeOrder: PlaceOrderRpc; payByCard: PayByCard };

/** Thrown by `PayByCard` when the order was cancelled before it was paid (migration 0012). */
export class OrderCancelledError extends Error {
  constructor() {
    super('order_cancelled');
    this.name = 'OrderCancelledError';
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** place_order errors that mean "this checkout cannot go ahead as it is" (409). */
const CONFLICTS: ReadonlySet<string> = new Set([
  'cart_empty',
  'address_invalid',
  'out_of_stock',
  'slot_unavailable',
  'coupon_invalid',
]);

/** PostgREST's codes for a missing, bad or expired JWT. */
const JWT_ERRORS: ReadonlySet<string> = new Set(['PGRST301', 'PGRST302', 'PGRST303']);

const json = (status: number, body: PlaceOrderResult | PlaceOrderError): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

const bearer = (req: Request): string | null => {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get('Authorization') ?? '');
  return match?.[1] ?? null;
};

/** out_of_stock carries the product names as a JSON array in DETAIL (migration 0010). */
function shortItems(details: string | null | undefined): string[] {
  try {
    const items: unknown = JSON.parse(details ?? '[]');
    return Array.isArray(items) ? items.filter((i): i is string => typeof i === 'string') : [];
  } catch {
    return [];
  }
}

function fromRpcError(error: NonNullable<RpcResult['error']>): Response {
  const code = error.message;
  if (code === 'not_authenticated' || (error.code && JWT_ERRORS.has(error.code))) {
    return json(401, { code: 'not_authenticated' });
  }
  if (code === 'out_of_stock') {
    return json(409, { code: 'out_of_stock', items: shortItems(error.details) });
  }
  if (CONFLICTS.has(code)) {
    return json(409, { code: code as PlaceOrderError['code'] });
  }
  if (code === 'invalid_request') {
    return json(400, { code: 'validation', issues: [{ path: '', message: code }] });
  }
  console.error('place_order failed', error);
  return json(500, { code: 'unknown' });
}

export function createHandler({
  placeOrder,
  payByCard,
}: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') {
      return json(405, { code: 'validation', issues: [{ path: '', message: 'Use POST' }] });
    }

    const jwt = bearer(req);
    if (!jwt) return json(401, { code: 'not_authenticated' });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json(400, {
        code: 'validation',
        issues: [{ path: '', message: 'Body must be JSON' }],
      });
    }
    const parsed = PlaceOrderInput.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        path: i.path.map(String).join('.'),
        message: i.message,
      }));
      return json(400, { code: 'validation', issues });
    }
    const input = parsed.data;

    const { data, error } = await placeOrder(jwt, {
      p_address_id: input.addressId,
      p_slot_id: input.slotId,
      p_pay: input.payMethod,
      p_request_id: input.requestId,
      ...(input.coupon ? { p_coupon: input.coupon } : {}),
    });
    if (error) return fromRpcError(error);

    const row = data?.[0];
    if (!row) {
      console.error('place_order returned no row');
      return json(500, { code: 'unknown' });
    }
    const order: CardOrder = {
      orderId: row.order_id,
      orderNumber: row.order_number,
      totalCents: row.total_cents,
    };

    let clientSecret: string | null = null;
    if (input.payMethod === 'card') {
      try {
        clientSecret = await payByCard(order);
      } catch (cause) {
        if (cause instanceof OrderCancelledError) return json(409, { code: 'order_expired' });
        console.error('card payment could not be set up', order.orderId, cause);
        return json(502, { code: 'payment_unavailable' });
      }
    }
    return json(200, { ...order, clientSecret });
  };
}
