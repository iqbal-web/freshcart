import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  getPushPermission,
  getPushToken,
  onPushOpened,
  onPushTokenChanged,
  requestPushPermission,
  trackedOrderFrom,
} from './notifications';

const mockConstants: { expoConfig: unknown; easConfig: unknown } = {
  expoConfig: null,
  easConfig: null,
};
let mockInExpoGo = false;
jest.mock('expo', () => ({ isRunningInExpoGo: () => mockInExpoGo }));
// Read lazily: the module under test loads expo-constants before this file's constants exist.
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConstants.expoConfig;
    },
    get easConfig() {
      return mockConstants.easConfig;
    },
  },
}));

const N = jest.mocked(Notifications);
const ORDER = '00000000-0000-4000-8000-0000000000c1';
const DEFAULT_ACTION = 'expo.modules.notifications.actions.DEFAULT';

type Status = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
const status = (s: Record<string, unknown>) =>
  ({
    granted: false,
    status: 'undetermined',
    canAskAgain: true,
    expires: 'never',
    ...s,
  }) as unknown as Status;

const response = (identifier: string, data: unknown, action = DEFAULT_ACTION) =>
  ({
    actionIdentifier: action,
    notification: { request: { identifier, content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  jest.clearAllMocks();
  mockConstants.expoConfig = { extra: { eas: { projectId: 'project-1' } } };
  mockConstants.easConfig = null;
  mockInExpoGo = false;
});

describe('getPushPermission', () => {
  it.each([
    ['granted', status({ granted: true, status: 'granted' })],
    ['granted', status({ ios: { status: 3 } })],
    ['undetermined', status({})],
    ['denied', status({ status: 'denied', canAskAgain: false })],
    ['denied', status({ status: 'undetermined', canAskAgain: false })],
  ])('reads %s', async (expected, answer) => {
    N.getPermissionsAsync.mockResolvedValueOnce(answer);
    await expect(getPushPermission()).resolves.toBe(expected);
  });
});

describe('requestPushPermission', () => {
  it('creates the orders channel before the prompt on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await expect(requestPushPermission()).resolves.toBe('granted');
    expect(N.setNotificationChannelAsync).toHaveBeenCalledWith(
      'orders',
      expect.objectContaining({ name: 'Order updates' }),
    );
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.requestPermissionsAsync.mock.invocationCallOrder[0] ?? 0,
    );
  });
});

describe('getPushToken', () => {
  it('returns the Expo token for the EAS project once permission is granted', async () => {
    N.getPermissionsAsync.mockResolvedValueOnce(status({ granted: true, status: 'granted' }));
    await expect(getPushToken()).resolves.toBe('ExponentPushToken[test]');
    expect(N.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'project-1' });
  });

  it('never asks for permission', async () => {
    await expect(getPushToken()).resolves.toBeNull();
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(N.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('returns null without an EAS project (Expo Go, before eas init)', async () => {
    mockConstants.expoConfig = { extra: {} };
    N.getPermissionsAsync.mockResolvedValueOnce(status({ granted: true, status: 'granted' }));
    await expect(getPushToken()).resolves.toBeNull();
  });

  it('returns null when Expo cannot be reached', async () => {
    N.getPermissionsAsync.mockResolvedValueOnce(status({ granted: true, status: 'granted' }));
    N.getExpoPushTokenAsync.mockRejectedValueOnce(new Error('network'));
    await expect(getPushToken()).resolves.toBeNull();
  });
});

describe('trackedOrderFrom', () => {
  it.each<[unknown, string | null]>([
    [{ url: `/orders/${ORDER}/track`, orderId: ORDER }, ORDER],
    [{ url: `/orders/${ORDER}/track?x=1` }, null],
    [{ url: `/checkout` }, null],
    [{ url: `https://evil.example/orders/${ORDER}/track` }, null],
    [{ orderId: ORDER }, null],
    [null, null],
  ])('%j → %s', (data, expected) => {
    expect(trackedOrderFrom(data)).toBe(expected);
  });
});

describe('onPushOpened', () => {
  const listener = () => {
    const handler = N.addNotificationResponseReceivedListener.mock.calls[0]?.[0];
    if (!handler) throw new Error('no listener');
    return handler;
  };

  it('opens the push that started the app once, and clears it', async () => {
    N.getLastNotificationResponseAsync.mockResolvedValueOnce(
      response('n1', { url: `/orders/${ORDER}/track` }),
    );
    const open = jest.fn();
    onPushOpened(open);
    await flush();
    // The listener may report the same tap: it is not opened twice.
    listener()(response('n1', { url: `/orders/${ORDER}/track` }));

    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(ORDER);
    expect(N.clearLastNotificationResponseAsync).toHaveBeenCalled();
  });

  it('opens later taps and ignores other actions and foreign links', async () => {
    const open = jest.fn();
    const stop = onPushOpened(open);
    await flush();
    listener()(response('n2', { url: `/orders/${ORDER}/track` }, 'reply'));
    listener()(response('n3', { url: '/checkout' }));
    listener()(response('n4', { url: `/orders/${ORDER}/track` }));
    expect(open.mock.calls).toEqual([[ORDER]]);

    stop();
    const subscription = N.addNotificationResponseReceivedListener.mock.results[0]?.value as {
      remove: jest.Mock;
    };
    expect(subscription.remove).toHaveBeenCalled();
  });
});

describe('Expo Go on Android', () => {
  // Expo Go has had no remote pushes on Android since SDK 53, and throws when they are used.
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockInExpoGo = true;
  });

  it('leaves push alone, so the app still starts', async () => {
    const unsubscribe = onPushTokenChanged(jest.fn());
    expect(N.addPushTokenListener).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
    await expect(getPushToken()).resolves.toBeNull();
    await expect(getPushPermission()).resolves.toBe('denied');
    expect(N.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('still uses push in a development build on Android', () => {
    mockInExpoGo = false;
    N.addPushTokenListener.mockReturnValue({ remove: jest.fn() });
    onPushTokenChanged(jest.fn());
    expect(N.addPushTokenListener).toHaveBeenCalledTimes(1);
  });
});
