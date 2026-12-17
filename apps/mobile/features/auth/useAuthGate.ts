/**
 * Applies the auth gate (features/auth/gate.ts) from the root layout. Returns the decision's
 * kind: the layout mounts the navigator once it is not 'wait' (a redirect needs a mounted
 * navigator) and hides the splash screen only on 'stay', so no screen flashes before a redirect.
 */
import { useRouter, useSegments } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';

import { type GateDecision, resolveGate } from './gate';
import { useSession } from './session';
import { useAuthStore } from './store';

function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useAuthStore.persist.onFinishHydration(onChange),
    () => useAuthStore.persist.hasHydrated(),
  );
}

export function useAuthGate(): GateDecision['kind'] {
  const { status } = useSession();
  const hydrated = useStoreHydrated();
  const isGuest = useAuthStore((s) => s.isGuest);
  const returnTo = useAuthStore((s) => s.returnTo);
  const inAuthGroup = useSegments()[0] === '(auth)';
  const router = useRouter();

  const decision = resolveGate({ session: status, hydrated, isGuest, inAuthGroup, returnTo });
  // Targets are constants or the stored returnTo, so this only changes when the decision does.
  const target = decision.kind === 'redirect' ? decision.to : null;

  useEffect(() => {
    if (target !== null) router.replace(target);
  }, [target, router]);

  // Signed in and off the auth screens: the return target has done its job.
  useEffect(() => {
    if (status === 'signedIn' && !inAuthGroup && returnTo !== null) {
      useAuthStore.getState().clearReturnTo();
    }
  }, [status, inAuthGroup, returnTo]);

  return decision.kind;
}
