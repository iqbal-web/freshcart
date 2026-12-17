/**
 * The Supabase session as React state (FC-13). Supabase Auth owns the session and its
 * storage; this only mirrors it so screens and the gate can react to sign-in and sign-out.
 */
import * as Sentry from '@sentry/react-native';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import type { SessionStatus } from './gate';
import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export type SessionState =
  | { status: Exclude<SessionStatus, 'signedIn'>; session: null }
  | { status: 'signedIn'; session: Session };

const LOADING: SessionState = { status: 'loading', session: null };

const SessionContext = createContext<SessionState>(LOADING);

type AuthClient = Pick<typeof supabase.auth, 'onAuthStateChange'>;

export function SessionProvider({
  children,
  auth = supabase.auth,
}: {
  children: ReactNode;
  /** Injectable for tests. */
  auth?: AuthClient;
}) {
  const [state, setState] = useState<SessionState>(LOADING);

  useEffect(() => {
    // Fires INITIAL_SESSION straight away with the stored session (or null), then on every
    // sign-in, token refresh and sign-out.
    const { data } = auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: 'signedIn', session } : { status: 'signedOut', session: null });
      // Only the opaque user id goes to Sentry, never email or name (ADR-020).
      Sentry.setUser(session ? { id: session.user.id } : null);
    });
    return () => data.subscription.unsubscribe();
  }, [auth]);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
