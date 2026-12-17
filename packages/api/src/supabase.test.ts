import { createSupabaseClient } from './supabase';

describe('createSupabaseClient', () => {
  it('refuses to start without URL and anon key', () => {
    expect(() => createSupabaseClient({ url: undefined, anonKey: 'key' })).toThrow(
      /\.env\.example/,
    );
    expect(() => createSupabaseClient({ url: 'https://x.supabase.co', anonKey: '' })).toThrow();
  });

  it('creates a client that keeps its session in the given storage', async () => {
    const storage = {
      getItem: jest.fn().mockResolvedValue(null),
      setItem: jest.fn().mockResolvedValue(undefined),
      removeItem: jest.fn().mockResolvedValue(undefined),
    };
    const client = createSupabaseClient({ url: 'https://x.supabase.co', anonKey: 'anon', storage });
    const { data } = await client.auth.getSession();
    expect(data.session).toBeNull();
    expect(storage.getItem).toHaveBeenCalled();
    client.auth.stopAutoRefresh();
  });
});
