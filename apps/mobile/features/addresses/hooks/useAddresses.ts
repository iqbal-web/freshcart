/**
 * Saved addresses as server state (FC-22, docs/04 useAddresses). Signed-in only: a guest has
 * none, and checkout asks them to sign in first (US-A6).
 */
import { addAddress, fetchAddresses, qk, setDefaultAddress } from '@freshcart/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Address, AddressInput } from '@freshcart/types';

import { withDefault } from '../logic/addresses';

import { useSession } from '@/features/auth/session';
import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function useAddresses() {
  const { status } = useSession();
  return useQuery({
    queryKey: qk.addresses(),
    queryFn: () => fetchAddresses(supabase),
    enabled: status === 'signedIn',
  });
}

/**
 * Moves the default at once and rolls back with a toast if the server refuses. It does not wait
 * for the network ('always'): offline it fails and rolls back straight away, rather than queue a
 * write that a restart could not replay.
 */
export function useSetDefaultAddress() {
  const client = useQueryClient();
  const key = qk.addresses();
  return useMutation({
    networkMode: 'always',
    mutationFn: (id: string) => setDefaultAddress(supabase, id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Address[]>(key);
      client.setQueryData<Address[]>(key, (list) => (list ? withDefault(list, id) : list));
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      showToast({ message: i18n.t('addresses.setDefaultFailed') });
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

/**
 * Saves a new address. Not optimistic: the server trims the fields and decides the default, so
 * the list shows the stored row. Like the default switch, it does not queue offline.
 */
export function useAddAddress() {
  const client = useQueryClient();
  const key = qk.addresses();
  return useMutation({
    networkMode: 'always',
    mutationFn: (input: AddressInput) => addAddress(supabase, input),
    onSuccess: (saved) => {
      client.setQueryData<Address[]>(key, (list) => {
        if (!list) return list;
        const next = [...list, saved];
        return saved.isDefault ? withDefault(next, saved.id) : next;
      });
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
