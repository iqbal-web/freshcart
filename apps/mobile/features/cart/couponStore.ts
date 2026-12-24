/**
 * The coupon code the shopper applied (US-14). Only the code is client state; its terms are
 * server state, read through useCartTotals with TanStack Query (CLAUDE.md rule 2).
 */
import { create } from 'zustand';

type CouponState = {
  code: string | null;
  apply(code: string): void;
  clear(): void;
};

export const useCouponStore = create<CouponState>()((set) => ({
  code: null,
  apply: (code) => set({ code }),
  clear: () => set({ code: null }),
}));
