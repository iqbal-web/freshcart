import { fakeQueryClient } from '../test/fakeQuery';

import { PROFILE_SELECT, type ProfileRow } from './mappers';
import {
  ProfileError,
  fetchAccountSummary,
  fetchProfile,
  forgetPushToken,
  savePushToken,
  setNotifyOrders,
  updateProfile,
} from './profile';

const USER = '00000000-0000-4000-8000-0000000000b1';

const row: ProfileRow = {
  id: USER,
  full_name: 'Riya Sen',
  phone: null,
  role: 'shopper',
  locale: 'bn',
  notify_orders: true,
};

describe('fetchProfile', () => {
  it("reads the caller's row by id", async () => {
    const { client, calls } = fakeQueryClient({ data: row, error: null });
    const profile = await fetchProfile(client, USER);

    expect(calls).toEqual([
      ['from', 'profiles'],
      ['select', PROFILE_SELECT],
      ['eq', 'id', USER],
      ['maybeSingle'],
    ]);
    expect(profile).toMatchObject({ id: USER, locale: 'bn', notifyOrders: true });
  });

  it('throws not_found when there is no row', async () => {
    const { client } = fakeQueryClient({ data: null, error: null });
    await expect(fetchProfile(client, USER)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('throws a ProfileError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchProfile(client, USER)).rejects.toBeInstanceOf(ProfileError);
  });
});

describe('setNotifyOrders', () => {
  it('updates notify_orders on the caller only', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await expect(setNotifyOrders(client, USER, false)).resolves.toBeUndefined();
    expect(calls).toEqual([
      ['from', 'profiles'],
      ['update', { notify_orders: false }],
      ['eq', 'id', USER],
    ]);
  });

  it('throws when the update fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(setNotifyOrders(client, USER, true)).rejects.toMatchObject({ code: 'unknown' });
  });
});

describe('savePushToken', () => {
  it.each([['ExponentPushToken[abc]'], [null]])('stores %p as push_token', async (token) => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await savePushToken(client, USER, token);
    expect(calls).toEqual([
      ['from', 'profiles'],
      ['update', { push_token: token }],
      ['eq', 'id', USER],
    ]);
  });

  it('throws when the update fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(savePushToken(client, USER, null)).rejects.toBeInstanceOf(ProfileError);
  });
});

describe('forgetPushToken', () => {
  it('clears push_token only while the profile still holds this token', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await forgetPushToken(client, USER, 'ExponentPushToken[abc]');
    expect(calls).toEqual([
      ['from', 'profiles'],
      ['update', { push_token: null }],
      ['eq', 'id', USER],
      ['eq', 'push_token', 'ExponentPushToken[abc]'],
    ]);
  });

  it('throws when the update fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(forgetPushToken(client, USER, 'x')).rejects.toBeInstanceOf(ProfileError);
  });
});

describe('fetchAccountSummary', () => {
  it('reads the counts in one call', async () => {
    const summary = { orderCount: 3, savedCents: 200, lastOrderId: null };
    const { client, calls } = fakeQueryClient({ data: summary, error: null });
    await expect(fetchAccountSummary(client)).resolves.toEqual(summary);
    expect(calls).toEqual([['rpc', 'account_summary', undefined]]);
  });

  it('rejects an answer of the wrong shape', async () => {
    const { client } = fakeQueryClient({ data: { orderCount: -1 }, error: null });
    await expect(fetchAccountSummary(client)).rejects.toBeInstanceOf(ProfileError);
  });
});

describe('updateProfile', () => {
  it('writes only the fields given', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await updateProfile(client, USER, { fullName: 'Riya Sen', phone: null });
    expect(calls).toEqual([
      ['from', 'profiles'],
      ['update', { full_name: 'Riya Sen', phone: null }],
      ['eq', 'id', USER],
    ]);
  });

  it('writes the language on its own', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await updateProfile(client, USER, { locale: 'bn' });
    expect(calls[1]).toEqual(['update', { locale: 'bn' }]);
  });

  it('throws a ProfileError when the update fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(updateProfile(client, USER, { locale: 'en' })).rejects.toBeInstanceOf(
      ProfileError,
    );
  });
});
