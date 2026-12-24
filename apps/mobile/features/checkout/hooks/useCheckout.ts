/**
 * The signed-in shopper's checkout (FC-23): their draft from the device and the one way to
 * change it. Screens never hold their own copy of the step or choices (ADR-035).
 */
import { useCallback, useSyncExternalStore } from 'react';

import { draftFor, useCheckoutDraft } from '../draftStore';

import type { CheckoutEvent, CheckoutState } from '../logic/machine';

/**
 * Whether the saved draft has loaded from the device. Until then the screen waits, so it never
 * shows the first step and then jumps, or saves over the draft it is about to load.
 */
export function useDraftLoaded(): boolean {
  return useSyncExternalStore(
    (onChange) => useCheckoutDraft.persist.onFinishHydration(onChange),
    () => useCheckoutDraft.persist.hasHydrated(),
  );
}

export function useCheckout(userId: string): {
  state: CheckoutState;
  send: (event: CheckoutEvent) => void;
} {
  const draft = useCheckoutDraft((s) => s.draft);
  const save = useCheckoutDraft((s) => s.send);
  const send = useCallback((event: CheckoutEvent) => save(userId, event), [save, userId]);
  return { state: draftFor(draft, userId), send };
}
