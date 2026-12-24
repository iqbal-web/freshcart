/**
 * Places the checkout as an order (FC-25, docs/04 usePlaceOrder). Never optimistic: nothing
 * changes on the device until the server has placed it. It does not wait for the network
 * ('always'): offline it fails at once rather than queue an order a restart could replay; the
 * button is disabled offline anyway (US-34).
 *
 * Every attempt carries the request id kept in the draft, so the automatic retries here, and a
 * tap after a timeout or a restart, return the order already placed instead of a second one
 * (ADR-037). Only failures that may not have reached the server, or 5xx, are retried.
 *
 * A card order comes back with a payment to make (FC-26): the draft and its request id stay,
 * marked as awaiting payment, so Finish paying asks for the same order again; the screen then
 * opens PaymentSheet. Anything else clears the draft.
 */
import { AppError, isAppError, placeOrder, type PlaceOrderFailure, qk } from '@freshcart/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { PlaceOrderResult } from '@freshcart/types';

import { useCheckoutDraft } from '../draftStore';
import { isComplete } from '../logic/machine';

import type { CheckoutState } from '../logic/machine';

import { useCouponStore } from '@/features/cart/couponStore';
import { cartKey } from '@/features/cart/hooks/useCart';
import { supabase } from '@/lib/supabase';

/** Tries after the first, for network failures and 5xx (docs/04: up to 3 in all). */
export const PLACE_ORDER_RETRIES = 2;

export function usePlaceOrder(userId: string) {
  const client = useQueryClient();
  return useMutation<PlaceOrderResult, PlaceOrderFailure, CheckoutState>({
    networkMode: 'always',
    mutationFn: async (state) => {
      const { addressId, slotId, payMethod } = state;
      if (!isComplete(state) || addressId === null || slotId === null || payMethod === null) {
        throw new AppError('validation');
      }
      const coupon = useCouponStore.getState().code;
      return placeOrder(supabase, {
        addressId,
        slotId,
        payMethod,
        requestId: useCheckoutDraft.getState().requestId(userId),
        ...(coupon === null ? {} : { coupon }),
      });
    },
    retry: (failures, error) =>
      isAppError(error) && error.retryable && failures < PLACE_ORDER_RETRIES,
    onSuccess: (order) => {
      // The server emptied the cart; show that at once, then refresh what the order changed.
      client.setQueryData(cartKey('signedIn'), []);
      if (order.clientSecret === null) useCheckoutDraft.getState().clear();
      else useCheckoutDraft.getState().awaitPayment(userId);
      useCouponStore.getState().clear();
      void client.invalidateQueries({ queryKey: qk.cart() });
      void client.invalidateQueries({ queryKey: qk.orders() });
      void client.invalidateQueries({ queryKey: ['slots'] });
      void client.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
