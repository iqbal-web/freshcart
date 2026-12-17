/**
 * Sign-in gate for guest actions (US-A6): checkout, wishlist, order history and account
 * details. A guest is sent to sign in, and comes back to `intent` afterwards (US-A5). The cart
 * is untouched, so it is still there after signing in.
 */
import { type Href, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useSession } from './session';
import { useAuthStore } from './store';

/** Returns `requireAuth(intent)`: true when signed in, else opens sign in and returns false. */
export function useRequireAuth(): (intent: Href) => boolean {
  const { status } = useSession();
  const router = useRouter();

  return useCallback(
    (intent) => {
      if (status === 'signedIn') return true;
      useAuthStore.getState().rememberReturnTo(intent);
      router.push('/sign-in');
      return false;
    },
    [status, router],
  );
}
