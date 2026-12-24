/**
 * The caller's profile (docs/04 useProfile / useUpdateProfile). Plain table reads and updates:
 * RLS lets a user change only their own row, and a trigger keeps `role` out of reach
 * (migration 0002). Each call names the user, since an admin's select would see every row.
 */
import { AccountSummary, type Profile } from '@freshcart/types';

import { PROFILE_SELECT, mapProfile } from './mappers';

import type { FreshCartClient } from './supabase';

export type ProfileErrorCode = 'not_found' | 'unknown';

export class ProfileError extends Error {
  constructor(
    readonly code: ProfileErrorCode,
    cause?: unknown,
  ) {
    super(`Profile request failed: ${code}`, { cause });
    this.name = 'ProfileError';
  }
}

export async function fetchProfile(client: FreshCartClient, userId: string): Promise<Profile> {
  const { data, error } = await client
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new ProfileError('unknown', error);
  if (!data) throw new ProfileError('not_found');
  return mapProfile(data);
}

/** Order status pushes on or off (US-41). `notify` reads it before each push (ADR-040). */
export async function setNotifyOrders(
  client: FreshCartClient,
  userId: string,
  on: boolean,
): Promise<void> {
  const { error } = await client.from('profiles').update({ notify_orders: on }).eq('id', userId);
  if (error) throw new ProfileError('unknown', error);
}

/** What Account can change on the profile (FC-32): name and phone, and the app language. */
export type ProfilePatch = { fullName?: string; phone?: string | null; locale?: string };

/**
 * Saves the name, phone or language (US-50). The language is written so emails and pushes can
 * use it (ADR-033); the app itself follows the choice kept on the device.
 */
export async function updateProfile(
  client: FreshCartClient,
  userId: string,
  patch: ProfilePatch,
): Promise<void> {
  const { error } = await client
    .from('profiles')
    .update({
      ...(patch.fullName === undefined ? {} : { full_name: patch.fullName }),
      ...(patch.phone === undefined ? {} : { phone: patch.phone }),
      ...(patch.locale === undefined ? {} : { locale: patch.locale }),
    })
    .eq('id', userId);
  if (error) throw new ProfileError('unknown', error);
}

/**
 * The Expo push token pushes go to (one device per profile, ADR-040); `null` forgets it, so
 * this device stops getting the account's pushes.
 */
export async function savePushToken(
  client: FreshCartClient,
  userId: string,
  token: string | null,
): Promise<void> {
  const { error } = await client.from('profiles').update({ push_token: token }).eq('id', userId);
  if (error) throw new ProfileError('unknown', error);
}

/**
 * Forgets `token` at sign-out, only while the profile still holds it: if the account has since
 * registered another phone, that phone keeps getting its pushes (ADR-041).
 */
export async function forgetPushToken(
  client: FreshCartClient,
  userId: string,
  token: string,
): Promise<void> {
  const { error } = await client
    .from('profiles')
    .update({ push_token: null })
    .eq('id', userId)
    .eq('push_token', token);
  if (error) throw new ProfileError('unknown', error);
}

/** Orders placed, coupon savings and the order "Buy again" repeats (US-50, migration 0016). */
export async function fetchAccountSummary(client: FreshCartClient): Promise<AccountSummary> {
  const { data, error } = await client.rpc('account_summary');
  if (error) throw new ProfileError('unknown', error);
  const parsed = AccountSummary.safeParse(data);
  if (!parsed.success) throw new ProfileError('unknown', parsed.error);
  return parsed.data;
}
