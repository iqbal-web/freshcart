import { Button, EmptyState, spacing, StepIndicator } from '@freshcart/ui';
import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCheckout, useDraftLoaded } from '../hooks/useCheckout';
import { useSlots } from '../hooks/useSlots';
import { canContinue, CHECKOUT_STEPS, isComplete, stepIndex } from '../logic/machine';
import { isBookable } from '../logic/slots';
import { AddressStep } from '../steps/AddressStep';
import { PaymentStep } from '../steps/PaymentStep';
import { SlotStep } from '../steps/SlotStep';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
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
 * the iOS swipe is off after the first step for the same reason (ADR-035).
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

  const index = stepIndex(state.step);
  const onFirstStep = index === 0;
  usePreventRemove(!onFirstStep, () => send({ type: 'back' }));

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

  if (!loaded || cart.isPending) return <View className="flex-1 bg-surface" />;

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
            disabled={!isOnline || !isComplete(state)}
            size="lg"
            fullWidth
            // The order itself is placed by the place-order function (FC-25).
            onPress={() => showToast({ message: t('checkout.placeOrderSoon') })}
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
