import { renderHook } from '@testing-library/react-native';

import { useAuthStore } from './store';
import { useRequireAuth } from './useRequireAuth';

const mockPush = jest.fn();
let mockStatus = 'signedOut';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('./session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/secureStorage');

beforeEach(() => {
  mockPush.mockClear();
  useAuthStore.getState().reset();
});

describe('useRequireAuth', () => {
  it('sends a guest to sign in and remembers where they were going', async () => {
    mockStatus = 'signedOut';
    const { result } = await renderHook(() => useRequireAuth());

    expect(result.current('/')).toBe(false);
    expect(mockPush).toHaveBeenCalledWith('/sign-in');
    expect(useAuthStore.getState().returnTo).toBe('/');
  });

  it('lets a signed-in user through', async () => {
    mockStatus = 'signedIn';
    const { result } = await renderHook(() => useRequireAuth());

    expect(result.current('/')).toBe(true);
    expect(mockPush).not.toHaveBeenCalled();
    expect(useAuthStore.getState().returnTo).toBeNull();
  });
});
