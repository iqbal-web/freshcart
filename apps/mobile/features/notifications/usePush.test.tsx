import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AppState } from 'react-native';

import { askForPush, syncPushToken } from './push';
import { useAskForPushAfterOrder, useOpenTappedPush, usePushRegistration } from './usePush';

import type { ReactNode } from 'react';

import { useProfile } from '@/features/account/hooks/useProfile';
import { getPushPermission, onPushOpened, onPushTokenChanged } from '@/lib/notifications';
import { createTestQueryClient } from '@/test/queryClient';

const USER = '00000000-0000-4000-8000-0000000000b1';
const ORDER = '00000000-0000-4000-8000-0000000000c1';
let mockSession: { status: string; session: unknown } = { status: 'signedOut', session: null };

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/auth/session', () => ({ useSession: () => mockSession }));
jest.mock('@/features/account/hooks/useProfile', () => ({ useProfile: jest.fn() }));
jest.mock('./push', () => ({
  askForPush: jest.fn(() => Promise.resolve('granted')),
  syncPushToken: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/notifications', () => ({
  getPushPermission: jest.fn(),
  onPushOpened: jest.fn(() => jest.fn()),
  onPushTokenChanged: jest.fn(() => jest.fn()),
}));

const signedIn = { status: 'signedIn', session: { user: { id: USER } } };
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
);
const profile = (notifyOrders: boolean) =>
  ({ data: { notifyOrders } }) as unknown as ReturnType<typeof useProfile>;

beforeEach(() => {
  jest.clearAllMocks();
  mockSession = { status: 'signedOut', session: null };
  jest.mocked(useProfile).mockReturnValue(profile(true));
  jest.mocked(getPushPermission).mockResolvedValue('undetermined');
});

describe('usePushRegistration', () => {
  it('does nothing for a guest', async () => {
    await renderHook(() => usePushRegistration(), { wrapper });
    expect(syncPushToken).not.toHaveBeenCalled();
  });

  it('registers at sign-in, on each return to the app and when the token changes', async () => {
    const appState = jest.spyOn(AppState, 'addEventListener');
    mockSession = signedIn;
    await renderHook(() => usePushRegistration(), { wrapper });
    expect(syncPushToken).toHaveBeenCalledWith(USER);

    const onChange = appState.mock.calls[0]?.[1];
    await act(() => onChange?.('background'));
    await act(() => onChange?.('active'));
    jest.mocked(onPushTokenChanged).mock.calls[0]?.[0]();
    expect(syncPushToken).toHaveBeenCalledTimes(3);
  });
});

describe('useOpenTappedPush', () => {
  it('waits for the gate, then opens the tapped order', async () => {
    const { rerender } = await renderHook(
      ({ ready }: { ready: boolean }) => useOpenTappedPush(ready),
      {
        initialProps: { ready: false },
      },
    );
    expect(onPushOpened).not.toHaveBeenCalled();

    await rerender({ ready: true });
    jest.mocked(onPushOpened).mock.calls[0]?.[0](ORDER);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/orders/[id]/track',
      params: { id: ORDER },
    });
  });
});

describe('useAskForPushAfterOrder', () => {
  it('asks once when it has never asked and order updates are on', async () => {
    mockSession = signedIn;
    await renderHook(() => useAskForPushAfterOrder(), { wrapper });
    await waitFor(() => expect(askForPush).toHaveBeenCalledWith(USER));
  });

  it.each([
    ['permission was already answered', 'granted', true, signedIn],
    ['permission was refused', 'denied', true, signedIn],
    ['order updates are off', 'undetermined', false, signedIn],
    ['it is a guest', 'undetermined', true, { status: 'signedOut', session: null }],
  ] as const)('does not ask when %s', async (_case, permission, on, session) => {
    mockSession = session;
    jest.mocked(getPushPermission).mockResolvedValue(permission);
    jest.mocked(useProfile).mockReturnValue(profile(on));
    await renderHook(() => useAskForPushAfterOrder(), { wrapper });
    await act(() => Promise.resolve());
    expect(askForPush).not.toHaveBeenCalled();
  });
});
