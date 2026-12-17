/**
 * Entry point of the place-order Edge Function (FC-25). The gateway has already checked the
 * JWT (verify_jwt); the RPC runs as that shopper, so RLS and auth.uid() apply. No secret is
 * needed: SUPABASE_URL and SUPABASE_ANON_KEY are provided by the runtime.
 */
import { createClient } from '@supabase/supabase-js';

import type { Database } from '@freshcart/types';

import { createHandler, type RpcResult } from './handler.ts';

function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const url = env('SUPABASE_URL');
const anonKey = env('SUPABASE_ANON_KEY');

Deno.serve(
  createHandler(async (jwt, args): Promise<RpcResult> => {
    const client = createClient<Database>(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.rpc('place_order', args);
    return { data, error };
  }),
);
