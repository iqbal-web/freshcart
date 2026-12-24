/**
 * Runs before every admin page (FC-34): refreshes the Supabase session cookies, sends signed-out
 * visitors to sign in (remembering where they were going) and signed-in ones away from it. Only
 * an optimistic check; whether the user is an admin is decided on the server by `requireAdmin`.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { proxyRedirect } from '@/features/auth/access';
import { refreshSession } from '@/lib/supabase/proxySession';

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await refreshSession(request);
  const target = proxyRedirect(request.nextUrl.pathname, signedIn);
  if (!target) return response;
  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep any refreshed session cookies, and the no-store headers that come with them.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  for (const name of ['cache-control', 'expires', 'pragma']) {
    const value = response.headers.get(name);
    if (value !== null) redirect.headers.set(name, value);
  }
  return redirect;
}

export const config = {
  // Everything except Next's assets and files with an extension (icons, images).
  matcher: ['/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)'],
};
