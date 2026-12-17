/**
 * A guest's cart (US-A6): product ids and quantities only, kept on the device. Client state,
 * since no server holds it (CLAUDE.md rule 2, ADR-030); prices and stock are always read live.
 * The lines move to the account's cart on sign-in (useGuestCartMerge).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { cartStorage } from '@/lib/secureStorage';

export type GuestLine = { productId: string; qty: number };

type GuestCartState = {
  lines: GuestLine[];
  /** 0 removes the line; a new product goes to the end. */
  setQty(productId: string, qty: number): void;
  clear(): void;
};

export const useGuestCart = create<GuestCartState>()(
  persist(
    (set) => ({
      lines: [],
      setQty: (productId, qty) =>
        set(({ lines }) => {
          if (qty <= 0) return { lines: lines.filter((l) => l.productId !== productId) };
          return lines.some((l) => l.productId === productId)
            ? { lines: lines.map((l) => (l.productId === productId ? { productId, qty } : l)) }
            : { lines: [...lines, { productId, qty }] };
        }),
      clear: () => set({ lines: [] }),
    }),
    { name: 'freshcart.guestCart', storage: createJSONStorage(() => cartStorage) },
  ),
);

/** The guest lines once the store has loaded from the device (it starts empty). */
export function guestLinesWhenReady(): Promise<GuestLine[]> {
  if (useGuestCart.persist.hasHydrated()) return Promise.resolve(useGuestCart.getState().lines);
  return new Promise((resolve) => {
    const unsubscribe = useGuestCart.persist.onFinishHydration((state) => {
      unsubscribe();
      resolve(state.lines);
    });
  });
}
