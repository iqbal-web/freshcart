import { qk } from '@freshcart/api';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { mergeGuestCart } from '../logic/merge';
import { guestLinesWhenReady, useGuestCart } from '../store';

import { useSession } from '@/features/auth/session';
import { showToast } from '@/features/feedback/toastStore';
import { supabase } from '@/lib/supabase';

/**
 * Mounted once at the root: when a shopper signs in, their guest cart joins the account's cart.
 * On failure the remaining lines stay on the device and are tried again next sign-in or launch.
 */
export function useGuestCartMerge() {
  const { status } = useSession();
  const client = useQueryClient();

  useEffect(() => {
    if (status !== 'signedIn') return;
    let cancelled = false;
    void (async () => {
      const lines = await guestLinesWhenReady();
      if (cancelled || lines.length === 0) return;
      try {
        await mergeGuestCart(supabase, lines, (id) => useGuestCart.getState().setQty(id, 0));
      } catch {
        showToast({ message: "We couldn't move your cart to your account yet. We'll try again." });
      } finally {
        void client.invalidateQueries({ queryKey: qk.cart() });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, client]);
}
