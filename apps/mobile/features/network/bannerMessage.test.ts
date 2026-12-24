import { bannerMessage } from './bannerMessage';

describe('bannerMessage (US-15)', () => {
  it('says the data is saved when offline', () => {
    expect(bannerMessage({ isOnline: false, queued: 0, isSyncing: false })).toEqual({
      variant: 'offline',
      message: "You're offline. Showing saved data.",
    });
  });

  it('counts the queued cart changes', () => {
    expect(bannerMessage({ isOnline: false, queued: 1, isSyncing: false })?.message).toBe(
      "You're offline. 1 cart change will sync when you're back online.",
    );
    expect(bannerMessage({ isOnline: false, queued: 3, isSyncing: false })?.message).toBe(
      "You're offline. 3 cart changes will sync when you're back online.",
    );
  });

  it('shows syncing after reconnecting, then nothing', () => {
    expect(bannerMessage({ isOnline: true, queued: 2, isSyncing: true })).toEqual({
      variant: 'syncing',
      message: 'Syncing 2 cart changes…',
    });
    expect(bannerMessage({ isOnline: true, queued: 0, isSyncing: true })).toBeNull();
  });

  it('stays out of the way for ordinary online writes', () => {
    expect(bannerMessage({ isOnline: true, queued: 1, isSyncing: false })).toBeNull();
  });
});
