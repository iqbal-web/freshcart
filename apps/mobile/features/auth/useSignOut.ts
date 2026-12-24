/**
 * Sign out (US-A8): stops this device getting the account's pushes (FC-28), ends the session,
 * clears every cached query (in memory and the copy saved on the device), the checkout draft and
 * the guest flag. The gate then sends the user to Welcome.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useSession } from './session';
import { useAuthStore } from './store';

import { useCheckoutDraft } from '@/features/checkout/draftStore';
import { forgetThisDevice } from '@/features/notifications/push';
import { queryPersister } from '@/lib/queryPersistence';
import { supabase } from '@/lib/supabase';

export function useSignOut(): () => Promise<void> {
  const queryClient = useQueryClient();
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;

  return useCallback(async () => {
    // While the session can still write to the profile; at most 3 s, and never blocks sign-out.
    if (userId !== null) await forgetThisDevice(userId);
    // 'local' ends this device's session only; other devices stay signed in. Supabase removes
    // the stored session even if the network call fails, so sign-out always works offline.
    await supabase.auth.signOut({ scope: 'local' });
    queryClient.clear();
    // The saved cache holds this account's cart and orders; the next person must not see them.
    await queryPersister.removeClient();
    // The draft names this account's address; it is keyed to the account, but goes all the same.
    useCheckoutDraft.getState().clear();
    useAuthStore.getState().reset();
  }, [queryClient, userId]);
}
