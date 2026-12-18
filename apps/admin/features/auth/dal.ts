/**
 * The admin's data access layer for auth (FC-34, US-63, ADR-048). Every page and server action
 * that reads or changes data calls `requireAdmin()` first: the proxy only checks that a session
 * cookie exists, so the real check is here, next to the data. RLS still guards every query.
 */
import { fetchProfile } from '@freshcart/api';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { isAdmin } from './access';

import { createServerSupabase } from '@/lib/supabase/server';

export type AdminSession = { userId: string; email: string; name: string | null };

/**
 * The signed-in user, verified with Supabase Auth, and whether they are an admin. Memoised per
 * render, so a layout and its page check once.
 */
const currentUser = cache(async () => {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const profile = await fetchProfile(supabase, user.id).catch(() => null);
  return {
    userId: user.id,
    email: user.email ?? '',
    name: profile?.fullName ?? null,
    admin: isAdmin(profile?.role),
  };
});

/** Signed-out visitors go to sign in; signed-in users who are not admins go to No access. */
export async function requireAdmin(): Promise<AdminSession> {
  const user = await currentUser();
  if (!user) redirect('/sign-in');
  if (!user.admin) redirect('/no-access');
  return { userId: user.userId, email: user.email, name: user.name };
}

/** For No access: who is signed in, so the page can name the account. */
export async function signedInEmail(): Promise<string | null> {
  return (await currentUser())?.email ?? null;
}
