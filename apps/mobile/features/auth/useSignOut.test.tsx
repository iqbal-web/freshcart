import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';

import { useAuthStore } from './store';
import { useSignOut } from './useSignOut';

import type { ReactNode } from 'react';

jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { signOut: jest.fn().mockResolvedValue({ error: null }) } },
}));
jest.mock('@/lib/secureStorage');

const { supabase } = jest.requireMock<{ supabase: { auth: { signOut: jest.Mock } } }>(
  '@/lib/supabase',
);

describe('useSignOut', () => {
  it('ends this device session, clears cached data and the guest flag', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['cart'], { lines: [] });
    useAuthStore.getState().continueAsGuest();
    useAuthStore.getState().rememberReturnTo('/');

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useSignOut(), { wrapper });
    await result.current();

    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(queryClient.getQueryData(['cart'])).toBeUndefined();
    expect(useAuthStore.getState()).toMatchObject({ isGuest: false, returnTo: null });
  });
});
