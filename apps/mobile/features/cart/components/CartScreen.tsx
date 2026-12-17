import { EmptyState, formatMoney, ListRow } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { useCart } from '../hooks/useCart';
import { itemCount } from '../logic/lines';

import { TabScreen } from '@/features/navigation/components/TabScreen';

/**
 * Cart tab. Lists what is in the cart; steppers, Undo, free-delivery progress, coupon and
 * totals arrive with the full cart screen (FC-19).
 */
export function CartScreen() {
  const router = useRouter();
  const cart = useCart();
  const items = cart.data ?? [];

  if (cart.isPending) return <TabScreen>{null}</TabScreen>;

  return (
    <TabScreen>
      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          body="Add groceries from Home or Search and they'll wait for you here."
          action={{ label: 'Start shopping', onPress: () => router.navigate('/') }}
        />
      ) : (
        <View className="gap-2">
          <Text className="font-sans text-caption text-ink-muted">
            {itemCount(items)} {itemCount(items) === 1 ? 'item' : 'items'}
          </Text>
          {items.map(({ product, qty }) => (
            <ListRow
              key={product.id}
              title={product.name}
              meta={`${qty} × ${formatMoney(product.priceCents)}`}
              right={
                <Text className="font-sans text-label text-ink">
                  {formatMoney(qty * product.priceCents)}
                </Text>
              }
            />
          ))}
        </View>
      )}
    </TabScreen>
  );
}
