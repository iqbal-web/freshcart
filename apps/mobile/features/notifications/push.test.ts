import { forgetPushToken, savePushToken } from '@freshcart/api';

import { askForPush, forgetThisDevice, resetPushStateForTests, syncPushToken } from './push';

import { getPushToken, requestPushPermission } from '@/lib/notifications';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/notifications', () => ({
  getPushToken: jest.fn(),
  requestPushPermission: jest.fn(),
}));
jest.mock('@freshcart/api', () => ({
  savePushToken: jest.fn(() => Promise.resolve()),
  forgetPushToken: jest.fn(() => Promise.resolve()),
}));

const USER = '00000000-0000-4000-8000-0000000000b1';
const OTHER = '00000000-0000-4000-8000-0000000000b2';
const TOKEN = 'ExponentPushToken[abc]';

beforeEach(() => {
  jest.clearAllMocks();
  resetPushStateForTests();
  jest.mocked(getPushToken).mockResolvedValue(TOKEN);
});

describe('syncPushToken', () => {
  it('saves the token once while it stays the same', async () => {
    await syncPushToken(USER);
    await syncPushToken(USER);
    expect(savePushToken).toHaveBeenCalledTimes(1);
    expect(jest.mocked(savePushToken).mock.calls[0]?.slice(1)).toEqual([USER, TOKEN]);
  });

  it('saves again for another account or a new token', async () => {
    await syncPushToken(USER);
    await syncPushToken(OTHER);
    jest.mocked(getPushToken).mockResolvedValue('ExponentPushToken[new]');
    await syncPushToken(OTHER);
    expect(savePushToken).toHaveBeenCalledTimes(3);
  });

  it('saves nothing without a token', async () => {
    jest.mocked(getPushToken).mockResolvedValue(null);
    await syncPushToken(USER);
    expect(savePushToken).not.toHaveBeenCalled();
  });

  it('tries again next time when the save fails', async () => {
    jest.mocked(savePushToken).mockRejectedValueOnce(new Error('offline'));
    await expect(syncPushToken(USER)).resolves.toBeUndefined();
    await syncPushToken(USER);
    expect(savePushToken).toHaveBeenCalledTimes(2);
  });
});

describe('askForPush', () => {
  it('registers once permission is granted', async () => {
    jest.mocked(requestPushPermission).mockResolvedValue('granted');
    await expect(askForPush(USER)).resolves.toBe('granted');
    expect(savePushToken).toHaveBeenCalled();
  });

  it('registers nothing when refused', async () => {
    jest.mocked(requestPushPermission).mockResolvedValue('denied');
    await expect(askForPush(USER)).resolves.toBe('denied');
    expect(savePushToken).not.toHaveBeenCalled();
  });
});

describe('forgetThisDevice', () => {
  it('forgets the token this device saved for the account', async () => {
    await syncPushToken(USER);
    await forgetThisDevice(USER);
    expect(jest.mocked(forgetPushToken).mock.calls[0]?.slice(1)).toEqual([USER, TOKEN]);
  });

  it('does nothing when this device saved no token for the account', async () => {
    await forgetThisDevice(USER);
    await syncPushToken(OTHER);
    await forgetThisDevice(USER);
    expect(forgetPushToken).not.toHaveBeenCalled();
  });

  it('gives up after 3 s, so sign-out is never held up', async () => {
    jest.useFakeTimers();
    try {
      await syncPushToken(USER);
      jest.mocked(forgetPushToken).mockReturnValueOnce(new Promise(() => undefined));
      const done = jest.fn();
      void forgetThisDevice(USER).then(done);
      await jest.advanceTimersByTimeAsync(2999);
      expect(done).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1);
      expect(done).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});
