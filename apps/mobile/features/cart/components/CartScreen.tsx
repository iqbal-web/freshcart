import { Button, EmptyState } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { useCartTotals } from '../hooks/useCartTotals';
import { useRemoveLine } from '../hooks/useRemoveLine';
import { useSetCartQty } from '../hooks/useSetCartQty';

import { CartLineRow } from './CartLineRow';
import { CartSummary } from './CartSummary';
import { CouponForm } from './CouponForm';
import { FreeDeliveryProgress } from './FreeDeliveryProgress';

import { useSession } from '@/features/auth/session';
import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { isAwaitingPayment, useCheckoutDraft } from '@/features/checkout/draftStore';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { useIsOnline } from '@/features/network/useNetworkStatus';
import { money } from '@/lib/money';

/**
 * Cart tab (FC-19, US-12 to US-14): lines with steppers and Remove (Undo for 4 s), free-delivery
 * progress, coupon and totals, and a sticky Checkout button. Guests sign in at checkout
 * (US-A6); their cart comes with them. An empty cart with a card order still to pay leads
 * back to checkout to finish paying (FC-26).
 */
export function CartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const { cart, items, totals, couponGone } = useCartTotals();
  const { mutate: setQty } = useSetCartQty();
  const remove = useRemoveLine();
  const isOnline = useIsOnline();
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;
  const awaiting = useCheckoutDraft((s) => isAwaitingPayment(s.draft, userId));

  if (cart.isPending) return <TabScreen>{null}</TabScreen>;
  if (items.length === 0 && awaiting) {
    return (
      <TabScreen>
        <EmptyState
          icon={ShoppingCart}
          title={t('cart.awaitingTitle')}
          body={t('cart.awaitingBody')}
          action={{ label: t('checkout.finishPaying'), onPress: () => router.push('/checkout') }}
        />
      </TabScreen>
    );
  }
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

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-6 px-gutter py-6"
      >
        <NetworkBanner />
        <FreeDeliveryProgress totals={totals} />
        <View>
          {items.map((item) => (
            <CartLineRow
              key={item.product.id}
              item={item}
              onChangeQuantity={(qty) => setQty({ product: item.product, qty })}
              onRemove={() => remove(item.product, item.qty)}
            />
          ))}
        </View>
        <CouponForm status={totals.coupon} isGone={couponGone} />
        <CartSummary totals={totals} />
      </ScrollView>
      {/* Outside the scroll view, so it never covers the last row (docs/05 sticky footer). */}
      <View className="border-t border-line bg-surface px-gutter py-3">
        <Button
          // US-34: checkout needs the server for stock, slot and payment.
          label={
            isOnline
              ? t('cart.checkout', { total: money(totals.totalCents) })
              : t('cart.checkoutOffline')
          }
          disabled={!isOnline}
          size="lg"
          fullWidth
          onPress={() => {
            // A guest signs in first and lands in checkout afterwards (docs/02 return to intent).
            if (requireAuth('/checkout')) router.push('/checkout');
          }}
        />
      </View>
    </View>
  );
}
