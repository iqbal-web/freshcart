/**
 * POST /functions/v1/notify (FC-28, US-41, docs/04, ADR-040). The database calls it through
 * pg_net for each new order event (migration 0013), with the shared secret from Vault in
 * `X-Notify-Secret`. It sends the shopper an Expo push about the order's new status when they
 * want order updates and have a device registered:
 *
 *   200 { sent: true } · 200 { sent: false, reason } · 400 bad body · 401 wrong secret
 *   405 not POST · 500 the database or Expo could not be reached
 *
 * The event that comes with placing the order is not pushed: the shopper is looking at the
 * Order placed screen. A token Expo says is gone (DeviceNotRegistered) is cleared. The database
 * and Expo calls are injected so the handler is tested without them.
 */
import { NotifyRequest } from '@freshcart/types';

import { pushText } from './messages.ts';

/** What notify needs to know about an event, read as the service role. */
export type EventInfo = {
  eventId: number;
  status: string;
  /** Whether this is the order's first event, written as it was placed. */
  first: boolean;
  order: { id: string; number: string; userId: string };
  profile: { pushToken: string | null; notifyOrders: boolean; locale: string } | null;
};

/** An Expo push message (https://docs.expo.dev/push-notifications/sending-notifications/). */
export type PushMessage = {
  to: string;
  title: string;
  body: string;
  sound: 'default';
  channelId: 'orders';
  data: { orderId: string; url: string };
};

/** Expo's answer for one message. */
export type PushTicket =
  { status: 'ok'; id: string } | { status: 'error'; message: string; details?: { error?: string } };

export type Deps = {
  secret: () => string;
  load: (eventId: number) => Promise<EventInfo | null>;
  send: (message: PushMessage) => Promise<PushTicket>;
  /** Forgets `token` for `userId`, unless the profile has another one by now. */
  clearToken: (userId: string, token: string) => Promise<void>;
};

type Reply =
  | { sent: true }
  | { sent: false; reason: string }
  | { error: 'bad_request' | 'not_authorized' | 'method' | 'unavailable' };

const json = (status: number, body: Reply): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Compares secrets in time that does not depend on where they differ. */
function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

export function createHandler({ secret, load, send, clearToken }: Deps) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const expected = secret();
    if (!expected || !sameSecret(req.headers.get('X-Notify-Secret') ?? '', expected)) {
      return json(401, { error: 'not_authorized' });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json(400, { error: 'bad_request' });
    }
    const parsed = NotifyRequest.safeParse(body);
    if (!parsed.success) return json(400, { error: 'bad_request' });

    try {
      const info = await load(parsed.data.eventId);
      if (!info) return json(200, { sent: false, reason: 'no_event' });
      if (info.first) return json(200, { sent: false, reason: 'placed' });
      const text = pushText(info.status, info.profile?.locale ?? 'en', info.order.number);
      if (!text) return json(200, { sent: false, reason: 'quiet_status' });
      if (!info.profile?.notifyOrders) return json(200, { sent: false, reason: 'turned_off' });
      const token = info.profile.pushToken;
      if (!token) return json(200, { sent: false, reason: 'no_device' });

      const ticket = await send({
        to: token,
        ...text,
        sound: 'default',
        channelId: 'orders',
        data: { orderId: info.order.id, url: `/orders/${info.order.id}/track` },
      });
      if (ticket.status === 'ok') return json(200, { sent: true });
      if (ticket.details?.error === 'DeviceNotRegistered') {
        await clearToken(info.order.userId, token);
        return json(200, { sent: false, reason: 'device_gone' });
      }
      console.error('Expo refused the push', info.eventId, ticket);
      return json(200, { sent: false, reason: 'refused' });
    } catch (cause) {
      console.error('notify failed', parsed.data.eventId, cause);
      return json(500, { error: 'unavailable' });
    }
  };
}
