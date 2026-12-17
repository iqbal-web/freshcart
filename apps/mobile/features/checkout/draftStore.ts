/**
 * The checkout draft (FC-23, US-35): the step and the choices made, kept on the device so that
 * checkout reopens where the shopper left it, even after the app was killed. Client state, so
 * Zustand (CLAUDE.md rule 2), on AsyncStorage like the query cache (ADR-032, ADR-035).
 *
 * A draft belongs to one account and lasts a day. Another account on the device, or an old
 * draft, starts from the beginning: slots and stock will have moved on. Sign-out clears it, and
 * so will a placed order (FC-25).
 */
import { CheckoutDraft } from '@freshcart/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  checkoutReducer,
  type CheckoutEvent,
  type CheckoutState,
  INITIAL_CHECKOUT,
} from './logic/machine';

/** How long a draft is kept. */
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

/** The checkout state for `userId` now: their saved draft, or a fresh start. */
export function draftFor(
  draft: CheckoutDraft | null,
  userId: string,
  now: number = Date.now(),
): CheckoutState {
  if (!draft || draft.userId !== userId || now - draft.savedAt > DRAFT_TTL_MS) {
    return INITIAL_CHECKOUT;
  }
  const { step, addressId, slotId, slotDay, payMethod } = draft;
  return { step, addressId, slotId, slotDay, payMethod };
}

type DraftState = {
  draft: CheckoutDraft | null;
  /** Applies an event to `userId`'s draft and saves the result. */
  send(userId: string, event: CheckoutEvent, now?: number): void;
  clear(): void;
};

export const useCheckoutDraft = create<DraftState>()(
  persist(
    (set, get) => ({
      draft: null,
      send: (userId, event, now = Date.now()) => {
        const current = draftFor(get().draft, userId, now);
        const next = checkoutReducer(current, event);
        // A refused or empty event changes nothing and does not refresh the draft's age.
        if (next === current) return;
        set({ draft: { ...next, userId, savedAt: now } });
      },
      clear: () => set({ draft: null }),
    }),
    {
      name: 'freshcart.checkoutDraft',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ draft }) => ({ draft }),
      // A draft from another app version, or damaged, is dropped rather than trusted.
      merge: (persisted, current) => {
        const parsed = CheckoutDraft.safeParse((persisted as { draft?: unknown } | null)?.draft);
        return { ...current, draft: parsed.success ? parsed.data : null };
      },
    },
  ),
);
