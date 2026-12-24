/**
 * Who may see what in the admin (FC-34, US-63). Pure, so it is tested without a server.
 */
import type { UserRole } from '@freshcart/types';

/** Pages a signed-out visitor may open. */
const PUBLIC_PATHS = ['/sign-in'];

/**
 * Where the proxy sends a request, or null to let it through. Only checks for a session (an
 * optimistic check); the role is checked on the server next to the data (`requireAdmin`).
 */
export function proxyRedirect(pathname: string, signedIn: boolean): string | null {
  const isPublic = PUBLIC_PATHS.includes(pathname);
  if (!signedIn && !isPublic) {
    return pathname === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(pathname)}`;
  }
  if (signedIn && isPublic) return '/';
  return null;
}

/** A `next` value is followed only when it is a path inside the admin, never another site. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export const isAdmin = (role: UserRole | null | undefined): boolean => role === 'admin';
