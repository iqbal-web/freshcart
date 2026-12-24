/**
 * Entry point of the notify Edge Function (FC-28, ADR-040). Deployed with --no-verify-jwt: the
 * database calls it with the shared secret NOTIFY_SECRET, not a user's JWT. It reads the event,
 * its order and the shopper's profile as the service role, and sends through Expo's push
 * service (EXPO_ACCESS_TOKEN, when set, is sent as Expo's optional access token).
 */
import { serviceClient } from '../_shared/clients.ts';

import { createHandler, type EventInfo, type PushTicket } from './handler.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

type EventRow = {
  id: number;
  status: string;
  order_id: string;
  orders: { id: string; number: string; user_id: string } | null;
};

Deno.serve(
  createHandler({
    secret: () => Deno.env.get('NOTIFY_SECRET') ?? '',

    load: async (eventId): Promise<EventInfo | null> => {
      const db = serviceClient();
      const event = await db
        .from('order_events')
        .select('id, status, order_id, orders(id, number, user_id)')
        .eq('id', eventId)
        .maybeSingle();
      if (event.error) throw event.error;
      const row = event.data as unknown as EventRow | null;
      if (!row?.orders) return null;

      const [first, profile] = await Promise.all([
        db
          .from('order_events')
          .select('id')
          .eq('order_id', row.order_id)
          .order('created_at')
          .order('id')
          .limit(1)
          .maybeSingle(),
        db
          .from('profiles')
          .select('push_token, notify_orders, locale')
          .eq('id', row.orders.user_id)
          .maybeSingle(),
      ]);
      if (first.error) throw first.error;
      if (profile.error) throw profile.error;

      return {
        eventId: row.id,
        status: row.status,
        first: first.data?.id === row.id,
        order: { id: row.orders.id, number: row.orders.number, userId: row.orders.user_id },
        profile: profile.data
          ? {
              pushToken: profile.data.push_token,
              notifyOrders: profile.data.notify_orders,
              locale: profile.data.locale,
            }
          : null,
      };
    },

    send: async (message): Promise<PushTicket> => {
      const token = Deno.env.get('EXPO_ACCESS_TOKEN');
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(message),
      });
      if (!response.ok) throw new Error(`Expo push answered ${response.status}`);
      const { data } = (await response.json()) as { data: PushTicket };
      return data;
    },

    clearToken: async (userId, token) => {
      const { error } = await serviceClient()
        .from('profiles')
        .update({ push_token: null })
        .eq('id', userId)
        .eq('push_token', token);
      if (error) throw error;
    },
  }),
);
