/**
 * This device's push token on the shopper's profile (FC-28, ADR-040, ADR-041). One device per
 * profile: the phone that registered last gets the pushes. Everything here is best effort: a push
 * that cannot be set up must never block signing in, ordering or signing out.
 */
import { forgetPushToken, savePushToken } from '@freshcart/api';

import { getPushToken, requestPushPermission, type PushPermission } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';

/** What this device last saved, so a token is written once per launch, not on every focus. */
let saved: { userId: string; token: string } | null = null;

/** Saves this device's token on `userId`'s profile when there is one and it has changed. */
export async function syncPushToken(userId: string): Promise<void> {
  const token = await getPushToken();
  if (token === null || (saved?.userId === userId && saved.token === token)) return;
  try {
    await savePushToken(supabase, userId, token);
    saved = { userId, token };
  } catch {
    // Tried again on the next launch or return to the app.
  }
}

/** Asks for permission (the system prompt, when it can still be shown), then registers. */
export async function askForPush(userId: string): Promise<PushPermission> {
  const permission = await requestPushPermission();
  if (permission === 'granted') await syncPushToken(userId);
  return permission;
}

const FORGET_TIMEOUT_MS = 3000;

/**
 * At sign-out: stop this device getting `userId`'s pushes. Waits at most 3 s, so a slow network
 * never holds up signing out; if it fails, the next account to register here replaces the token.
 */
export async function forgetThisDevice(userId: string): Promise<void> {
  const mine = saved;
  saved = null;
  if (mine?.userId !== userId) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    forgetPushToken(supabase, userId, mine.token).catch(() => undefined),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, FORGET_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
}

/** Tests only. */
export function resetPushStateForTests(): void {
  saved = null;
}
