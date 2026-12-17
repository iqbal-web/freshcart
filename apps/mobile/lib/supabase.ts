/**
 * The app's Supabase client (FC-13). Public URL and anon key only (CLAUDE.md rule 7); the
 * session is kept in SecureStore (lib/secureStorage.ts).
 */
import { createSupabaseClient } from '@freshcart/api';
import { AppState } from 'react-native';

import { sessionStorage } from './secureStorage';

export const supabase = createSupabaseClient({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  storage: sessionStorage,
});

// Refresh the token only while the app is in the foreground, as Supabase recommends for
// native apps: a backgrounded app cannot run the refresh timer reliably.
AppState.addEventListener('change', (state) => {
  if (state === 'active') void supabase.auth.startAutoRefresh();
  else void supabase.auth.stopAutoRefresh();
});
