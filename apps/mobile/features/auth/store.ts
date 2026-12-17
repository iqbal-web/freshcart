/**
 * Client-side auth state (CLAUDE.md rule 2: client state in Zustand). Holds only what the
 * server does not know: whether this device chose guest mode (US-A6), and where to return to
 * after signing in (US-A5), and the email waiting for its code. The session itself belongs to Supabase (features/auth/session.tsx).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Href } from 'expo-router';

import { flagStorage } from '@/lib/secureStorage';

/** The email a code was sent to, kept while the user is on the verify screen. */
export type PendingVerification = {
  email: string;
  mode: 'signIn' | 'signUp';
  /** Sign up only: for the "Welcome to FreshCart, {first name}" toast (US-A5). */
  fullName?: string | undefined;
};

type AuthState = {
  /** Chose "Continue as guest" on Welcome; kept across launches. */
  isGuest: boolean;
  /** The screen a sign-in gate interrupted, e.g. checkout. Not persisted. */
  returnTo: Href | null;
  /** Not persisted: an app restart mid-verify starts again from sign in. */
  pending: PendingVerification | null;
  continueAsGuest(): void;
  startVerification(pending: PendingVerification): void;
  /** Called by a sign-in gate before it opens sign-in (US-A6). */
  rememberReturnTo(href: Href): void;
  /** Called once the user is back where they were, so the target is used once. */
  clearReturnTo(): void;
  /** Sign out (US-A8): back to a first-launch state. */
  reset(): void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isGuest: false,
      returnTo: null,
      pending: null,
      continueAsGuest: () => set({ isGuest: true }),
      startVerification: (pending) => set({ pending }),
      rememberReturnTo: (href) => set({ returnTo: href }),
      clearReturnTo: () => set({ returnTo: null }),
      reset: () => set({ isGuest: false, returnTo: null, pending: null }),
    }),
    {
      name: 'freshcart.auth',
      storage: createJSONStorage(() => flagStorage),
      partialize: (state) => ({ isGuest: state.isGuest }),
    },
  ),
);
