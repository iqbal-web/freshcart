/**
 * Where the auth gate sends the user (US-A1, US-A5, US-A6). Pure, so every case is tested;
 * features/auth/useAuthGate.ts applies the result.
 */
import type { Href } from 'expo-router';

export type SessionStatus = 'loading' | 'signedIn' | 'signedOut';

export type GateInput = {
  session: SessionStatus;
  /** The persisted auth store has been read from storage. */
  hydrated: boolean;
  isGuest: boolean;
  /** The current route is inside app/(auth). */
  inAuthGroup: boolean;
  returnTo: Href | null;
};

export type GateDecision =
  /** Not known yet: keep the splash screen up. */
  { kind: 'wait' } | { kind: 'stay' } | { kind: 'redirect'; to: Href };

export const WELCOME: Href = '/welcome';
export const HOME: Href = '/';

export function resolveGate(input: GateInput): GateDecision {
  if (!input.hydrated || input.session === 'loading') return { kind: 'wait' };

  // Just signed in on an auth screen: go back to what they were doing, else Home (US-A5).
  if (input.session === 'signedIn') {
    return input.inAuthGroup ? { kind: 'redirect', to: input.returnTo ?? HOME } : { kind: 'stay' };
  }

  // Signed out. Guests may browse, and may open sign-in themselves (US-A6).
  if (input.isGuest || input.inAuthGroup) return { kind: 'stay' };

  // First launch, or after sign-out (US-A1, US-A8).
  return { kind: 'redirect', to: WELCOME };
}
