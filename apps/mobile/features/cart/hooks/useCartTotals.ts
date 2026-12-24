import { qk, validateCoupon } from '@freshcart/api';
import { CouponCode } from '@freshcart/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useCouponStore } from '../couponStore';
import { computeTotals } from '../logic/totals';

import { useCart } from './useCart';

import { supabase } from '@/lib/supabase';

const FIVE_MINUTES = 5 * 60 * 1000;

const couponQuery = (code: string) => ({
  queryKey: qk.coupon(code),
  queryFn: () => validateCoupon(supabase, code),
  staleTime: FIVE_MINUTES,
});

/**
 * Cart lines, totals and the applied coupon (docs/04 useCartTotals). `couponGone` is true when
 * an applied code stopped being valid (expired or used up since).
 */
export function useCartTotals() {
  const cart = useCart();
  const code = useCouponStore((s) => s.code);
  const coupon = useQuery({ ...couponQuery(code ?? ''), enabled: code !== null });
  const items = cart.data ?? [];
  return {
    cart,
    items,
    totals: computeTotals(items, coupon.data ?? null),
    couponGone: code !== null && coupon.data === null,
  };
}

/**
 * Checks a typed code and applies it when valid (US-14: invalid codes show an inline message).
 * Fails with message 'invalid' or 'network'.
 */
export function useApplyCoupon() {
  const client = useQueryClient();
  return useMutation<string, Error, string>({
    mutationFn: async (raw) => {
      const parsed = CouponCode.safeParse(raw);
      if (!parsed.success) throw new Error('invalid');
      let coupon;
      try {
        coupon = await client.fetchQuery(couponQuery(parsed.data));
      } catch {
        throw new Error('network');
      }
      if (!coupon) throw new Error('invalid');
      return coupon.code;
    },
    onSuccess: (code) => useCouponStore.getState().apply(code),
  });
}
