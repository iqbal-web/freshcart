/**
 * The checkout draft (FC-23, US-35): the step and the choices made, kept on the device so that
 * checkout reopens where the shopper left it, even after the app was killed. Client state, so
 * Zustand (CLAUDE.md rule 2), on AsyncStorage like the query cache (ADR-032, ADR-035).
 *
 * A draft belongs to one account and lasts a day. Another account on the device, or an old
 * draft, starts from the beginning: slots and stock will have moved on. Sign-out clears it, and
 * so does a placed order (FC-25). A card order waiting for its payment keeps it, request id
 * included, so Finish paying asks for the same order again (FC-26).
 */
import { CheckoutDraft } from '@freshcart/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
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

/** `userId`'s draft if it is still theirs to resume, else null. */
const liveDraft = (draft: CheckoutDraft | null, userId: string, now: number) =>
  draft && draft.userId === userId && now - draft.savedAt <= DRAFT_TTL_MS ? draft : null;

/** Whether `userId` has a card order placed and still to pay (FC-26). */
export const isAwaitingPayment = (
  draft: CheckoutDraft | null,
  userId: string | null,
  now: number = Date.now(),
): boolean => userId !== null && (liveDraft(draft, userId, now)?.awaitingPayment ?? false);

type DraftState = {
  draft: CheckoutDraft | null;
  /** Applies an event to `userId`'s draft and saves the result. */
  send(userId: string, event: CheckoutEvent, now?: number): void;
  /**
   * The id of `userId`'s place-order attempt: the one already made, so a retry (even after a
   * restart) cannot place a second order, else a new one, saved before it is sent.
   */
  requestId(userId: string, now?: number, makeId?: () => string): string;
  /** The card order is placed; keep the draft and its request id until it is paid. */
  awaitPayment(userId: string, now?: number): void;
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
        const live = liveDraft(get().draft, userId, now);
        set({
          draft: {
            ...next,
            userId,
            savedAt: now,
            requestId: live?.requestId ?? null,
            awaitingPayment: live?.awaitingPayment ?? false,
          },
        });
      },
      requestId: (userId, now = Date.now(), makeId = randomUUID) => {
        const saved = liveDraft(get().draft, userId, now)?.requestId;
        if (saved) return saved;
        const id = makeId();
        set({
          draft: {
            ...draftFor(get().draft, userId, now),
            userId,
            savedAt: now,
            requestId: id,
            awaitingPayment: false,
          },
        });
        return id;
      },
      awaitPayment: (userId, now = Date.now()) => {
        const live = liveDraft(get().draft, userId, now);
        if (!live) return;
        set({ draft: { ...live, savedAt: now, awaitingPayment: true } });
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
