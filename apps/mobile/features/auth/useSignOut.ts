/**
 * Sign out (US-A8): ends the session, clears every cached query and the guest flag. The gate
 * then sends the user to Welcome.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useAuthStore } from './store';

import { supabase } from '@/lib/supabase';

export function useSignOut(): () => Promise<void> {
  const queryClient = useQueryClient();

  return useCallback(async () => {
    // 'local' ends this device's session only; other devices stay signed in. Supabase removes
    // the stored session even if the network call fails, so sign-out always works offline.
    await supabase.auth.signOut({ scope: 'local' });
    queryClient.clear();
    useAuthStore.getState().reset();
  }, [queryClient]);
}
