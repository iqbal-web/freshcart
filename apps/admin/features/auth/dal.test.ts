import { fetchProfile } from '@freshcart/api';
import { redirect } from 'next/navigation';

import { requireAdmin, signedInEmail } from './dal';

const USER = '00000000-0000-4000-8000-0000000000c1';
const mockGetUser = jest.fn();
jest.mock('@/lib/supabase/server', () => ({
  createServerSupabase: () => Promise.resolve({ auth: { getUser: mockGetUser } }),
}));
jest.mock('@freshcart/api', () => ({ fetchProfile: jest.fn() }));
// redirect() ends rendering by throwing; the mock throws too, so code after it never runs.
jest.mock('next/navigation', () => ({
  redirect: jest.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const profile = (role: 'admin' | 'shopper') => ({
  id: USER,
  fullName: 'Nadia Rahman',
  phone: null,
  role,
  locale: 'en',
  notifyOrders: true,
});
const signedIn = () =>
  mockGetUser.mockResolvedValue({ data: { user: { id: USER, email: 'nadia@freshcart.test' } } });

beforeEach(() => jest.clearAllMocks());

describe('requireAdmin (US-63)', () => {
  it('sends a signed-out visitor to sign in', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    await expect(requireAdmin()).rejects.toThrow('redirect /sign-in');
  });

  it('sends a shopper to No access', async () => {
    signedIn();
    jest.mocked(fetchProfile).mockResolvedValue(profile('shopper'));
    await expect(requireAdmin()).rejects.toThrow('redirect /no-access');
    expect(redirect).toHaveBeenCalledWith('/no-access');
  });

  it('treats an unreadable profile as not an admin', async () => {
    signedIn();
    jest.mocked(fetchProfile).mockRejectedValue(new Error('boom'));
    await expect(requireAdmin()).rejects.toThrow('redirect /no-access');
  });

  it('lets an admin through, with who they are', async () => {
    signedIn();
    jest.mocked(fetchProfile).mockResolvedValue(profile('admin'));
    await expect(requireAdmin()).resolves.toEqual({
      userId: USER,
      email: 'nadia@freshcart.test',
      name: 'Nadia Rahman',
    });
  });
});

describe('signedInEmail', () => {
  it('is null when signed out', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    await expect(signedInEmail()).resolves.toBeNull();
  });
});
