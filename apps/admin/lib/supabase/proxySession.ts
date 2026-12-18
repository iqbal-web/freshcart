/**
 * Refreshes the Supabase session in the proxy, before any page renders (FC-34). Refreshed
 * tokens go to both the request (so this render sees them) and the response (so the browser
 * keeps them), with the no-store headers Supabase asks for, so a CDN never caches a session.
 */
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import type { Database } from '@freshcart/types';

import { supabaseEnv } from './env';

export async function refreshSession(
  request: NextRequest,
): Promise<{ response: NextResponse; signedIn: boolean }> {
  const { url, anonKey } = supabaseEnv();
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });
  // Verifies the token's signature (and refreshes it when due); nothing runs between
  // creating the client and this call, as @supabase/ssr requires.
  const { data } = await supabase.auth.getClaims();
  return { response, signedIn: Boolean(data?.claims.sub) };
}
