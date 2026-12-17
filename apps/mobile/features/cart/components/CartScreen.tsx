import { EmptyState } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';

import { TabScreen } from '@/features/navigation/components/TabScreen';

/** Cart tab. Shows the empty state until the cart query and lines land (FC-18, FC-19). */
export function CartScreen() {
  const router = useRouter();
  return (
    <TabScreen>
      <EmptyState
        icon={ShoppingCart}
        title="Your cart is empty"
        body="Add groceries from Home or Search and they'll wait for you here."
        action={{ label: 'Start shopping', onPress: () => router.navigate('/') }}
      />
    </TabScreen>
  );
}
