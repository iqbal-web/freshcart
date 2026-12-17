/**
 * Supabase client factory shared by the apps. Each app passes its own session storage:
 * SecureStore on mobile (docs/06-coding-standards.md), cookies in the admin later (FC-34).
 * Only the public URL and anon key are ever used here (CLAUDE.md rule 7).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@freshcart/types';

export type FreshCartClient = SupabaseClient<Database>;

/** The async key/value store Supabase Auth persists the session in. */
export type AuthStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export type SupabaseConfig = {
  url: string | undefined;
  anonKey: string | undefined;
  storage?: AuthStorage;
};

export function createSupabaseClient({ url, anonKey, storage }: SupabaseConfig): FreshCartClient {
  if (!url || !anonKey) {
    throw new Error(
      'Supabase URL and anon key are missing. Copy .env.example to .env and fill them in.',
    );
  }
  return createClient<Database>(url, anonKey, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      // Native apps have no URL to read a session from; sign-in is by emailed code.
      detectSessionInUrl: false,
    },
  });
}
