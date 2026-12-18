'use server';
/**
 * Sign in by emailed code and sign out (FC-34), as Server Actions: the session cookies are
 * written on the server, never readable by page scripts. The same calls as the mobile app
 * (`sendSignInCode`, `verifyEmailCode`), so only existing accounts get a code.
 */
import { AuthFlowError, sendSignInCode, verifyEmailCode } from '@freshcart/api';
import { EmailForm, OtpCode } from '@freshcart/types';
import { redirect } from 'next/navigation';

import { safeNext } from './access';
import { AUTH_MESSAGES } from './messages';

import { createServerSupabase } from '@/lib/supabase/server';

export type SignInState =
  | { step: 'email'; email: string; error: string | null }
  | { step: 'code'; email: string; error: string | null };

const messageFor = (e: unknown): string =>
  AUTH_MESSAGES[e instanceof AuthFlowError ? e.code : 'unknown'];

export async function sendCode(_prev: SignInState, form: FormData): Promise<SignInState> {
  const raw = String(form.get('email') ?? '');
  const parsed = EmailForm.safeParse({ email: raw });
  if (!parsed.success) return { step: 'email', email: raw, error: AUTH_MESSAGES.invalid_email };
  try {
    await sendSignInCode(await createServerSupabase(), parsed.data.email);
    return { step: 'code', email: parsed.data.email, error: null };
  } catch (e) {
    return { step: 'email', email: parsed.data.email, error: messageFor(e) };
  }
}

export async function verifyCode(prev: SignInState, form: FormData): Promise<SignInState> {
  const code = OtpCode.safeParse(String(form.get('code') ?? '').trim());
  if (!code.success) return { ...prev, step: 'code', error: 'Enter the 6-digit code' };
  try {
    await verifyEmailCode(await createServerSupabase(), prev.email, code.data);
  } catch (e) {
    return { ...prev, step: 'code', error: messageFor(e) };
  }
  // The page that sent them to sign in, if any; requireAdmin decides whether they may see it.
  redirect(safeNext(String(form.get('next') ?? '')));
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/sign-in');
}
