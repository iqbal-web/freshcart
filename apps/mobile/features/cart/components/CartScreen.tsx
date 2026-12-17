import { Button, EmptyState, formatMoney } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';

import { useCartTotals } from '../hooks/useCartTotals';
import { useRemoveLine } from '../hooks/useRemoveLine';
import { useSetCartQty } from '../hooks/useSetCartQty';

import { CartLineRow } from './CartLineRow';
import { CartSummary } from './CartSummary';
import { CouponForm } from './CouponForm';
import { FreeDeliveryProgress } from './FreeDeliveryProgress';

import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { showToast } from '@/features/feedback/toastStore';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { useIsOnline } from '@/features/network/useNetworkStatus';

/**
 * Cart tab (FC-19, US-12 to US-14): lines with steppers and Remove (Undo for 4 s), free-delivery
 * progress, coupon and totals, and a sticky Checkout button. Guests sign in at checkout
 * (US-A6); their cart comes with them.
 */
export function CartScreen() {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const { cart, items, totals, couponGone } = useCartTotals();
  const { mutate: setQty } = useSetCartQty();
  const remove = useRemoveLine();
  const isOnline = useIsOnline();

  if (cart.isPending) return <TabScreen>{null}</TabScreen>;
  if (items.length === 0) {
    return (
      <TabScreen>
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          body="Deals and your usual items are on Home."
          action={{ label: 'Start shopping', onPress: () => router.navigate('/') }}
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
              ? `Checkout · ${formatMoney(totals.totalCents)}`
              : 'Checkout needs a connection'
          }
          disabled={!isOnline}
          size="lg"
          fullWidth
          onPress={() => {
            if (requireAuth('/cart')) showToast({ message: 'Checkout is coming soon' });
          }}
        />
      </View>
    </View>
  );
}
