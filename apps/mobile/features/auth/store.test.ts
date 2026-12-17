import { useAuthStore } from './store';

import type { memoryStorage } from '@/test/memoryStorage';

import { flagStorage } from '@/lib/secureStorage';

jest.mock('@/lib/secureStorage');

beforeEach(() => {
  useAuthStore.getState().reset();
});

describe('useAuthStore', () => {
  it('remembers guest mode across launches, and nothing else', async () => {
    useAuthStore.getState().continueAsGuest();
    useAuthStore.getState().rememberReturnTo('/');

    await Promise.resolve();
    const saved = JSON.parse(
      (flagStorage as ReturnType<typeof memoryStorage>).data.get('freshcart.auth') ?? '{}',
    ) as { state: object };
    expect(saved.state).toEqual({ isGuest: true });
  });

  it('keeps the return target until it is cleared', () => {
    useAuthStore.getState().rememberReturnTo({ pathname: '/', params: { from: 'checkout' } });
    expect(useAuthStore.getState().returnTo).toEqual({
      pathname: '/',
      params: { from: 'checkout' },
    });

    useAuthStore.getState().clearReturnTo();
    expect(useAuthStore.getState().returnTo).toBeNull();
  });

  it('reset returns to a first-launch state', () => {
    useAuthStore.getState().continueAsGuest();
    useAuthStore.getState().rememberReturnTo('/');
    useAuthStore.getState().reset();

    expect(useAuthStore.getState()).toMatchObject({ isGuest: false, returnTo: null });
  });
});
