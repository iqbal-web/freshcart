/**
 * Supabase clients the Edge Functions share (FC-26; Stripe is in stripe.ts). Secrets are read when first needed, not at start,
 * so a function that does not need one (a cash order) still works where it is not set.
 * SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY come from the runtime;
 * the other secrets are set with `supabase secrets set` (docs/09).
 */
import { createClient } from '@supabase/supabase-js';

import type { Database } from '@freshcart/types';

export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Supabase as the shopper whose JWT this is: RLS and auth.uid() apply. */
export const userClient = (jwt: string) =>
  createClient<Database>(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** Supabase as the service role, for what only it may do (payments 0011, push tokens 0013). */
export const serviceClient = () =>
  createClient<Database>(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
