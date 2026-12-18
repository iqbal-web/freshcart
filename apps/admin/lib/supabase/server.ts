/**
 * Supabase for Server Components and Server Actions (FC-34, ADR-048). One client per request,
 * reading and writing the session cookies through Next's cookie store. Server Components cannot
 * set cookies, so their writes are dropped; the proxy refreshes the session before each render.
 */
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import type { FreshCartClient } from '@freshcart/api';
import type { Database } from '@freshcart/types';

import { supabaseEnv } from './env';

export async function createServerSupabase(): Promise<FreshCartClient> {
  const { url, anonKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy has already refreshed the session.
        }
      },
    },
  });
}
