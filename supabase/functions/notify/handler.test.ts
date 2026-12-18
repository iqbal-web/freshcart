import { assertEquals } from '@std/assert';

import { createHandler, type EventInfo, type PushMessage, type PushTicket } from './handler.ts';
import { pushText } from './messages.ts';

const ORDER = '00000000-0000-4000-8000-0000000000d1';
const USER = '00000000-0000-4000-8000-000000000003';
const TOKEN = 'ExponentPushToken[abc]';

const info = (over: Partial<EventInfo> = {}): EventInfo => ({
  eventId: 7,
  status: 'out_for_delivery',
  first: false,
  order: { id: ORDER, number: 'FC-1042', userId: USER },
  profile: { pushToken: TOKEN, notifyOrders: true, locale: 'en' },
  ...over,
});

function setup(
  event: EventInfo | null | Error = info(),
  ticket: PushTicket | Error = { status: 'ok', id: 't1' },
) {
  const sent: PushMessage[] = [];
  const cleared: [string, string][] = [];
  const handler = createHandler({
    secret: () => 's3cret',
    load: () => (event instanceof Error ? Promise.reject(event) : Promise.resolve(event)),
    send: (message) => {
      sent.push(message);
      return ticket instanceof Error ? Promise.reject(ticket) : Promise.resolve(ticket);
    },
    clearToken: (userId, token) => {
      cleared.push([userId, token]);
      return Promise.resolve();
    },
  });
  return { handler, sent, cleared };
}

const post = (body: unknown, secret: string | null = 's3cret', method = 'POST') =>
  new Request('http://localhost/notify', {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(secret === null ? {} : { 'X-Notify-Secret': secret }),
    },
    ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });

async function send(handler: (req: Request) => Promise<Response>, req: Request) {
  const res = await handler(req);
  return { status: res.status, body: (await res.json()) as unknown };
}

const quietly = async <T>(run: () => Promise<T>): Promise<T> => {
  const error = console.error;
  console.error = () => undefined;
  try {
    return await run();
  } finally {
    console.error = error;
  }
};

Deno.test('pushes the new status to the shopper, opening tracking on tap', async () => {
  const { handler, sent } = setup();
  assertEquals(await send(handler, post({ eventId: 7 })), { status: 200, body: { sent: true } });
  assertEquals(sent, [
    {
      to: TOKEN,
      title: 'Out for delivery',
      body: 'Your order FC-1042 is on its way.',
      sound: 'default',
      channelId: 'orders',
      data: { orderId: ORDER, url: `/orders/${ORDER}/track` },
    },
  ]);
});

Deno.test("writes in the shopper's language", async () => {
  const { handler, sent } = setup(
    info({ profile: { pushToken: TOKEN, notifyOrders: true, locale: 'bn' } }),
  );
  await send(handler, post({ eventId: 7 }));
  assertEquals(sent[0]?.title, 'ডেলিভারির পথে');
});

Deno.test('refuses a call without the shared secret', async () => {
  const { handler, sent } = setup();
  assertEquals((await send(handler, post({ eventId: 7 }, null))).status, 401);
  assertEquals((await send(handler, post({ eventId: 7 }, 'guess'))).status, 401);
  assertEquals(sent, []);
});

Deno.test('refuses other methods and bad bodies', async () => {
  const { handler } = setup();
  assertEquals((await send(handler, post(null, 's3cret', 'GET'))).status, 405);
  assertEquals((await send(handler, post('not json'))).status, 400);
  assertEquals((await send(handler, post({ eventId: 'seven' }))).status, 400);
});

Deno.test('sends nothing for the event written as the order is placed', async () => {
  const { handler, sent } = setup(info({ status: 'paid', first: true }));
  assertEquals(await send(handler, post({ eventId: 7 })), {
    status: 200,
    body: { sent: false, reason: 'placed' },
  });
  assertEquals(sent, []);
});

Deno.test('sends nothing while a card order waits for payment', async () => {
  const { handler, sent } = setup(info({ status: 'pending_payment' }));
  assertEquals((await send(handler, post({ eventId: 7 }))).body, {
    sent: false,
    reason: 'quiet_status',
  });
  assertEquals(sent, []);
});

Deno.test('respects a shopper who turned order updates off, or has no device', async () => {
  const off = setup(info({ profile: { pushToken: TOKEN, notifyOrders: false, locale: 'en' } }));
  assertEquals((await send(off.handler, post({ eventId: 7 }))).body, {
    sent: false,
    reason: 'turned_off',
  });
  const none = setup(info({ profile: { pushToken: null, notifyOrders: true, locale: 'en' } }));
  assertEquals((await send(none.handler, post({ eventId: 7 }))).body, {
    sent: false,
    reason: 'no_device',
  });
  assertEquals([...off.sent, ...none.sent], []);
});

Deno.test('says so for an event that no longer exists', async () => {
  const { handler } = setup(null);
  assertEquals((await send(handler, post({ eventId: 7 }))).body, {
    sent: false,
    reason: 'no_event',
  });
});

Deno.test('forgets a device Expo says is gone', async () => {
  const { handler, cleared } = setup(info(), {
    status: 'error',
    message: 'not registered',
    details: { error: 'DeviceNotRegistered' },
  });
  assertEquals((await send(handler, post({ eventId: 7 }))).body, {
    sent: false,
    reason: 'device_gone',
  });
  assertEquals(cleared, [[USER, TOKEN]]);
});

Deno.test('reports other refusals without forgetting the device', async () => {
  const { handler, cleared } = setup(info(), { status: 'error', message: 'too big' });
  const reply = await quietly(() => send(handler, post({ eventId: 7 })));
  assertEquals(reply.body, { sent: false, reason: 'refused' });
  assertEquals(cleared, []);
});

Deno.test('answers 500 when the database or Expo cannot be reached', async () => {
  const db = setup(new Error('db down'));
  assertEquals((await quietly(() => send(db.handler, post({ eventId: 7 })))).status, 500);
  const expo = setup(info(), new Error('expo down'));
  assertEquals((await quietly(() => send(expo.handler, post({ eventId: 7 })))).status, 500);
});

Deno.test('has a text for every status that sends a push, and none for pending_payment', () => {
  for (const status of ['paid', 'picking', 'out_for_delivery', 'delivered', 'cancelled']) {
    assertEquals(pushText(status, 'en', 'FC-1')?.body.includes('FC-1'), true);
    assertEquals(pushText(status, 'bn', 'FC-1')?.body.includes('FC-1'), true);
  }
  assertEquals(pushText('pending_payment', 'en', 'FC-1'), null);
  // An unknown language falls back to English.
  assertEquals(pushText('delivered', 'fr', 'FC-1')?.title, 'Delivered');
});
