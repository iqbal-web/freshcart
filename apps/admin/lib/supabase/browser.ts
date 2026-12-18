'use client';
/**
 * Supabase in the browser (FC-35), for Realtime and writes from client components. It reads the
 * session from the cookies the server set, so it acts as the signed-in admin under RLS. One
 * client per tab: Realtime keeps a single socket open.
 */
import { createBrowserClient } from '@supabase/ssr';

import type { FreshCartClient } from '@freshcart/api';
import type { Database } from '@freshcart/types';

import { supabaseEnv } from './env';

let client: FreshCartClient | undefined;

export function getBrowserSupabase(): FreshCartClient {
  if (!client) {
    const { url, anonKey } = supabaseEnv();
    client = createBrowserClient<Database>(url, anonKey);
  }
  return client;
}
