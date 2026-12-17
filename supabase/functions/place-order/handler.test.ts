import { assertEquals } from '@std/assert';

import { createHandler, type PlaceOrderArgs, type RpcResult } from './handler.ts';

const ADDRESS = '00000000-0000-4000-8000-0000000000a1';
const SLOT = '00000000-0000-4000-8000-0000000000b1';
const REQUEST = '00000000-0000-4000-8000-0000000000c1';
const ORDER = '00000000-0000-4000-8000-0000000000d1';

const cash = { addressId: ADDRESS, slotId: SLOT, payMethod: 'cash', requestId: REQUEST };
const placed: RpcResult = {
  data: [{ order_id: ORDER, order_number: 'FC-1042', total_cents: 1199 }],
  error: null,
};
const failed = (message: string, details?: string, code?: string): RpcResult => ({
  data: null,
  error: { message, details: details ?? null, ...(code ? { code } : {}) },
});

/** A handler whose RPC answers `result` and records how it was called. */
function setup(result: RpcResult = placed) {
  const calls: { jwt: string; args: PlaceOrderArgs }[] = [];
  const handler = createHandler((jwt, args) => {
    calls.push({ jwt, args });
    return Promise.resolve(result);
  });
  return { handler, calls };
}

const post = (body: unknown, auth: string | null = 'Bearer user-jwt') =>
  new Request('http://localhost/place-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

async function send(handler: (r: Request) => Promise<Response>, req: Request) {
  const res = await handler(req);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

Deno.test('places a cash order as the shopper and returns it', async () => {
  const { handler, calls } = setup();
  const res = await send(handler, post({ ...cash, coupon: ' fresh10 ' }));
  assertEquals(res, {
    status: 200,
    body: { orderId: ORDER, orderNumber: 'FC-1042', totalCents: 1199, clientSecret: null },
  });
  assertEquals(calls, [
    {
      jwt: 'user-jwt',
      args: {
        p_address_id: ADDRESS,
        p_slot_id: SLOT,
        p_pay: 'cash',
        p_request_id: REQUEST,
        p_coupon: 'FRESH10',
      },
    },
  ]);
});

Deno.test('sends no coupon when there is none', async () => {
  const { handler, calls } = setup();
  await send(handler, post(cash));
  assertEquals('p_coupon' in (calls[0]?.args ?? {}), false);
});

Deno.test('refuses a request without a bearer token, before calling the database', async () => {
  const { handler, calls } = setup();
  assertEquals(await send(handler, post(cash, null)), {
    status: 401,
    body: { code: 'not_authenticated' },
  });
  assertEquals(calls.length, 0);
});

Deno.test('refuses a body that is not JSON or not a PlaceOrderInput', async () => {
  const { handler, calls } = setup();
  const notJson = await send(handler, post('{nope'));
  assertEquals(notJson.status, 400);
  assertEquals(notJson.body.code, 'validation');

  const noRequest = await send(handler, post({ ...cash, requestId: undefined }));
  assertEquals(noRequest.status, 400);
  assertEquals(
    (noRequest.body.issues as { path: string }[]).map((i) => i.path),
    ['requestId'],
  );
  assertEquals(calls.length, 0);
});

Deno.test('refuses card orders until card payment exists (FC-26)', async () => {
  const { handler, calls } = setup();
  assertEquals(await send(handler, post({ ...cash, payMethod: 'card' })), {
    status: 409,
    body: { code: 'pay_method_unavailable' },
  });
  assertEquals(calls.length, 0);
});

Deno.test('names the products that ran out', async () => {
  const { handler } = setup(failed('out_of_stock', '["Eggs, free range","Milk"]'));
  assertEquals(await send(handler, post(cash)), {
    status: 409,
    body: { code: 'out_of_stock', items: ['Eggs, free range', 'Milk'] },
  });
});

Deno.test('reports out_of_stock with no names when the detail is unreadable', async () => {
  const { handler } = setup(failed('out_of_stock', 'Milk'));
  assertEquals((await send(handler, post(cash))).body, { code: 'out_of_stock', items: [] });
});

for (const code of ['cart_empty', 'address_invalid', 'slot_unavailable', 'coupon_invalid']) {
  Deno.test(`passes ${code} on as a 409`, async () => {
    const { handler } = setup(failed(code));
    assertEquals(await send(handler, post(cash)), { status: 409, body: { code } });
  });
}

Deno.test('maps a refused or expired JWT to 401', async () => {
  for (const result of [
    failed('not_authenticated'),
    failed('JWT expired', undefined, 'PGRST303'),
  ]) {
    const { handler } = setup(result);
    assertEquals(await send(handler, post(cash)), {
      status: 401,
      body: { code: 'not_authenticated' },
    });
  }
});

Deno.test('hides anything unexpected behind a 500', async () => {
  const quiet = console.error;
  console.error = () => undefined;
  try {
    for (const result of [failed('deadlock detected'), { data: [], error: null }]) {
      const { handler } = setup(result);
      assertEquals(await send(handler, post(cash)), { status: 500, body: { code: 'unknown' } });
    }
  } finally {
    console.error = quiet;
  }
});

Deno.test('answers CORS preflight and refuses other methods', async () => {
  const { handler } = setup();
  const preflight = await handler(
    new Request('http://localhost/place-order', { method: 'OPTIONS' }),
  );
  assertEquals(preflight.status, 200);
  assertEquals(preflight.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
  await preflight.body?.cancel();

  const get = await send(handler, new Request('http://localhost/place-order'));
  assertEquals(get.status, 405);
});
