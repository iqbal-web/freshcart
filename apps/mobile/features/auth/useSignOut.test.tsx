import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';

import { useAuthStore } from './store';
import { useSignOut } from './useSignOut';

import type { ReactNode } from 'react';

import { useCheckoutDraft } from '@/features/checkout/draftStore';
import { forgetThisDevice } from '@/features/notifications/push';
import { createTestQueryClient } from '@/test/queryClient';

jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { signOut: jest.fn().mockResolvedValue({ error: null }) } },
}));
jest.mock('@/lib/secureStorage');
jest.mock('@/features/auth/session', () => ({
  useSession: () => ({ status: 'signedIn', session: { user: { id: USER } } }),
}));
jest.mock('@/features/notifications/push', () => ({
  forgetThisDevice: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/queryPersistence', () => ({
  queryPersister: { removeClient: jest.fn().mockResolvedValue(undefined) },
}));

const { queryPersister } = jest.requireMock<{ queryPersister: { removeClient: jest.Mock } }>(
  '@/lib/queryPersistence',
);
const { supabase } = jest.requireMock<{ supabase: { auth: { signOut: jest.Mock } } }>(
  '@/lib/supabase',
);

const USER = '00000000-0000-4000-8000-0000000000b1';

describe('useSignOut', () => {
  it('ends this device session, clears cached data (memory and device) and the guest flag', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['cart'], { lines: [] });
    useAuthStore.getState().continueAsGuest();
    useAuthStore.getState().rememberReturnTo('/');
    useCheckoutDraft.getState().send('00000000-0000-4000-8000-000000000003', {
      type: 'choosePayment',
      payMethod: 'cash',
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useSignOut(), { wrapper });
    await result.current();

    // This device stops getting the account's pushes, while the session can still say so.
    expect(forgetThisDevice).toHaveBeenCalledWith(USER);
    expect(jest.mocked(forgetThisDevice).mock.invocationCallOrder[0]).toBeLessThan(
      supabase.auth.signOut.mock.invocationCallOrder[0] ?? 0,
    );
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(queryClient.getQueryData(['cart'])).toBeUndefined();
    // The copy saved on the device goes too, so the next person never sees this cart.
    expect(queryPersister.removeClient).toHaveBeenCalled();
    expect(useAuthStore.getState()).toMatchObject({ isGuest: false, returnTo: null });
    expect(useCheckoutDraft.getState().draft).toBeNull();
  });
});
