import { type PlaceOrderFailure, qk } from '@freshcart/api';
import { Button, EmptyState, spacing, StepIndicator } from '@freshcart/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PlaceOrderResult, Slot } from '@freshcart/types';

import { useCheckout, useDraftLoaded } from '../hooks/useCheckout';
import { usePlaceOrder } from '../hooks/usePlaceOrder';
import { useSlots } from '../hooks/useSlots';
import { canContinue, CHECKOUT_STEPS, isComplete, stepIndex } from '../logic/machine';
import { isBookable } from '../logic/slots';
import { AddressStep } from '../steps/AddressStep';
import { PaymentStep } from '../steps/PaymentStep';
import { SlotStep } from '../steps/SlotStep';

import type { Href } from 'expo-router';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { useCouponStore } from '@/features/cart/couponStore';
import { useCartTotals } from '@/features/cart/hooks/useCartTotals';
import { showToast } from '@/features/feedback/toastStore';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { useIsOnline } from '@/features/network/useNetworkStatus';
import { money } from '@/lib/money';

/**
 * Checkout (FC-23, US-30 to US-35): address → delivery slot → payment on one screen, driven by
 * the machine in the shopper's draft, so it reopens at the same step after a restart. Back
 * (header, Android button) steps back inside checkout and leaves it only from the first step;
 * the iOS swipe is off after the first step for the same reason (ADR-035). Place order sends
 * the checkout to place-order (FC-25) and opens the order-placed screen in its place.
 */
export function CheckoutScreen() {
  const { t } = useTranslation();
  const session = useSession();
  if (session.status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title={t('checkout.signInTitle')}
          body={t('checkout.signInBody')}
          returnTo="/checkout"
        />
      </TabScreen>
    );
  }
  return <ShopperCheckout userId={session.session.user.id} />;
}

function ShopperCheckout({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const loaded = useDraftLoaded();
  const { state, send } = useCheckout(userId);
  const { cart, items, totals } = useCartTotals();
  const addresses = useAddresses();
  // Same query as the picker shows when on the chosen slot's day, so this adds no request.
  const slots = useSlots(state.step === 'slot' ? state.slotDay : null);
  const isOnline = useIsOnline();
  const client = useQueryClient();
  const placing = usePlaceOrder(userId);
  // Where checkout is going once it may be left: set after an order or a failure that the cart
  // must fix. Until the next render Back would still step back, so navigation waits for it.
  const [exit, setExit] = useState<Href | null>(null);

  const index = stepIndex(state.step);
  const onFirstStep = index === 0;
  usePreventRemove(!onFirstStep && exit === null, () => send({ type: 'back' }));

  useEffect(() => {
    if (exit === null) return;
    if (typeof exit === 'object') router.replace(exit);
    else router.navigate(exit);
  }, [exit, router]);

  const placed = (order: PlaceOrderResult) => {
    const slot = client
      .getQueryData<Slot[]>(qk.slots(state.slotDay ?? ''))
      ?.find((s) => s.id === state.slotId);
    setExit({
      pathname: '/order-placed',
      params: {
        number: order.orderNumber,
        total: String(order.totalCents),
        ...(slot ? { startsAt: slot.startsAt, endsAt: slot.endsAt } : {}),
      },
    });
  };

  // Each refusal goes back to the step, or the cart, that can fix it (docs/04 place-order).
  const failed = (error: PlaceOrderFailure) => {
    const say = (message: string) => showToast({ message });
    switch (error.code) {
      case 'out_of_stock':
      case 'cart_empty':
        void client.invalidateQueries({ queryKey: qk.cart() });
        void client.invalidateQueries({ queryKey: ['products'] });
        say(
          error.code === 'out_of_stock' && error.items.length > 0
            ? t('checkout.errors.out_of_stock_items', { items: error.items.join(', ') })
            : t(`checkout.errors.${error.code}`),
        );
        setExit('/cart');
        return;
      case 'slot_unavailable':
        void client.invalidateQueries({ queryKey: ['slots'] });
        send({ type: 'goTo', step: 'slot' });
        say(t('checkout.errors.slot_unavailable'));
        return;
      case 'address_invalid':
        void client.invalidateQueries({ queryKey: qk.addresses() });
        send({ type: 'goTo', step: 'address' });
        say(t('checkout.errors.address_invalid'));
        return;
      case 'coupon_invalid':
        useCouponStore.getState().clear();
        say(t('checkout.errors.coupon_invalid'));
        return;
      case 'not_authenticated':
        say(t('checkout.errors.not_authenticated'));
        return;
      default:
        say(t('checkout.errors.unknown'));
    }
  };

  const names = CHECKOUT_STEPS.map((s) => t(`checkout.steps.${s}`));
  const progress = t('checkout.progressValue', {
    current: index + 1,
    total: CHECKOUT_STEPS.length,
    name: names[index],
  });

  // Screen readers hear the new step when Continue or Back changes it, not on first open.
  const shownStep = useRef(state.step);
  useEffect(() => {
    if (shownStep.current === state.step) return;
    shownStep.current = state.step;
    AccessibilityInfo.announceForAccessibility(progress);
  }, [state.step, progress]);

  // Leaving: the draft and cart may already be cleared, so show nothing rather than step 1.
  if (!loaded || cart.isPending || exit !== null) return <View className="flex-1 bg-surface" />;

  if (items.length === 0) {
    return (
      <TabScreen>
        <EmptyState
          icon={ShoppingCart}
          title={t('cart.emptyTitle')}
          body={t('cart.emptyBody')}
          action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
        />
      </TabScreen>
    );
  }

  // A chosen address must still exist (removed on another device?), and a chosen slot must
  // still have room and not have started.
  const addressKnown = addresses.data?.some((a) => a.id === state.addressId) ?? false;
  const slotOpen = isBookable(slots.data, state.slotId);
  const ready =
    canContinue(state) &&
    (state.step !== 'address' || addressKnown) &&
    (state.step !== 'slot' || slotOpen);
  const onPayment = state.step === 'payment';
  // Card payment arrives with FC-26; until then only cash orders can be placed (ADR-037).
  const placeable = isComplete(state) && state.payMethod === 'cash';

  return (
    <View className="flex-1 bg-surface">
      <Stack.Screen options={{ gestureEnabled: onFirstStep }} />
      <ScrollView
        // A new key per step starts each step scrolled to the top.
        key={state.step}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-6 px-gutter py-6"
      >
        <NetworkBanner />
        <StepIndicator
          steps={names}
          current={index}
          label={t('checkout.progressLabel')}
          valueText={progress}
        />
        {state.step === 'address' ? (
          <AddressStep state={state} send={send} />
        ) : state.step === 'slot' ? (
          <SlotStep state={state} send={send} />
        ) : (
          <PaymentStep state={state} send={send} />
        )}
      </ScrollView>

      {/* Outside the scroll view, so it never covers the last option (docs/05 sticky footer). */}
      <View
        className="border-t border-line bg-surface px-gutter pt-3"
        style={{ paddingBottom: insets.bottom + spacing[3] }}
      >
        {onPayment ? (
          <Button
            // US-34: placing an order needs the server for stock, slot and payment.
            label={
              isOnline
                ? t('checkout.placeOrder', { total: money(totals.totalCents) })
                : t('cart.checkoutOffline')
            }
            disabled={!isOnline || !placeable}
            loading={placing.isPending}
            size="lg"
            fullWidth
            onPress={() => {
              if (placing.isPending) return;
              placing.mutate(state, { onSuccess: placed, onError: failed });
            }}
          />
        ) : (
          <Button
            label={t('checkout.continue')}
            disabled={!ready}
            size="lg"
            fullWidth
            onPress={() => send({ type: 'continue' })}
          />
        )}
      </View>
    </View>
  );
}
