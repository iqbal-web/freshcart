/**
 * The signed-in user's profile as server state (docs/04 useProfile / useUpdateProfile). FC-32
 * adds the name, phone and language; FC-28 needs the order updates setting.
 */
import {
  fetchProfile,
  type ProfilePatch,
  qk,
  setNotifyOrders,
  updateProfile,
} from '@freshcart/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Profile } from '@freshcart/types';

import { useSession } from '@/features/auth/session';
import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

function useUserId(): string | null {
  const session = useSession();
  return session.status === 'signedIn' ? session.session.user.id : null;
}

export function useProfile() {
  const userId = useUserId();
  return useQuery({
    queryKey: qk.profile(),
    queryFn: () => fetchProfile(supabase, userId ?? ''),
    enabled: userId !== null,
  });
}

/**
 * Order status pushes on or off (US-41). Flips at once and rolls back with a toast if the server
 * refuses; like the default address, it does not queue offline ('always').
 */
export function useSetNotifyOrders() {
  const client = useQueryClient();
  const userId = useUserId();
  const key = qk.profile();
  return useMutation({
    networkMode: 'always',
    mutationFn: (on: boolean) => setNotifyOrders(supabase, userId ?? '', on),
    onMutate: async (on) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Profile>(key);
      client.setQueryData<Profile>(key, (p) => (p ? { ...p, notifyOrders: on } : p));
      return { previous };
    },
    onError: (_error, _on, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      showToast({ message: i18n.t('account.orderUpdatesFailed') });
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

/**
 * Saves the name, phone or language (FC-32, docs/04 useUpdateProfile). Not optimistic: the edit
 * screen waits for the server, then the cached profile takes the new values. Fails at once
 * offline ('always'), so the form can say so.
 */
export function useUpdateProfile() {
  const client = useQueryClient();
  const userId = useUserId();
  const key = qk.profile();
  return useMutation({
    networkMode: 'always',
    mutationFn: (patch: ProfilePatch) => updateProfile(supabase, userId ?? '', patch),
    onSuccess: (_data, patch) => {
      client.setQueryData<Profile>(key, (p) => (p ? { ...p, ...patch } : p));
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
