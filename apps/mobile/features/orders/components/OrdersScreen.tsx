import { EmptyState } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ReceiptText } from 'lucide-react-native';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { TabScreen } from '@/features/navigation/components/TabScreen';

/** Orders tab. Guests are asked to sign in (US-A6); the order list arrives in FC-30. */
export function OrdersScreen() {
  const router = useRouter();
  const { status } = useSession();

  return (
    <TabScreen>
      {status === 'signedIn' ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders yet"
          body="Your orders and their delivery status will show here."
          action={{ label: 'Start shopping', onPress: () => router.navigate('/') }}
        />
      ) : (
        <SignInPrompt
          title="Sign in to see your orders"
          body="Track deliveries and reorder your usual groceries."
          returnTo="/orders"
        />
      )}
    </TabScreen>
  );
}
