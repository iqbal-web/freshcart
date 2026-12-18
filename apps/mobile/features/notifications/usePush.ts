/**
 * Push wiring (FC-28, ADR-041). The root layout's hooks never show the permission prompt: the
 * app asks only on Order placed (`useAskForPushAfterOrder`) and from the Account switch.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { askForPush, syncPushToken } from './push';

import { useProfile } from '@/features/account/hooks/useProfile';
import { useSession } from '@/features/auth/session';
import { getPushPermission, onPushOpened, onPushTokenChanged } from '@/lib/notifications';

/**
 * While signed in, keeps this device's token on the profile: at sign-in and launch, on each
 * return to the app (permission may have been given in Settings meanwhile) and when the system
 * replaces the token.
 */
export function usePushRegistration(): void {
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;

  useEffect(() => {
    if (userId === null) return;
    const sync = () => void syncPushToken(userId);
    sync();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    const stopTokenWatch = onPushTokenChanged(sync);
    return () => {
      appState.remove();
      stopTokenWatch();
    };
  }, [userId]);
}

/**
 * A tapped push opens its order's tracking, also when the tap started the app. Waits for `ready`
 * (the auth gate has placed the user), so the gate's redirect cannot replace the screen.
 */
export function useOpenTappedPush(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    return onPushOpened((id) => router.push({ pathname: '/orders/[id]/track', params: { id } }));
  }, [ready]);
}

/**
 * On Order placed: the moment a push is plainly useful, so the one time the app shows the
 * permission prompt by itself. Only when it has never been asked and order updates are on.
 */
export function useAskForPushAfterOrder(): void {
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;
  const notifyOrders = useProfile().data?.notifyOrders;

  useEffect(() => {
    if (userId === null || notifyOrders !== true) return;
    let active = true;
    void getPushPermission().then((permission) => {
      if (active && permission === 'undetermined') void askForPush(userId);
    });
    return () => {
      active = false;
    };
  }, [userId, notifyOrders]);
}
