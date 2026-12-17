import { EmptyState } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ReceiptText } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { TabScreen } from '@/features/navigation/components/TabScreen';

/** Orders tab. Guests are asked to sign in (US-A6); the order list arrives in FC-30. */
export function OrdersScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { status } = useSession();

  return (
    <TabScreen>
      {status === 'signedIn' ? (
        <EmptyState
          icon={ReceiptText}
          title={t('orders.emptyTitle')}
          body={t('orders.emptyBody')}
          action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
        />
      ) : (
        <SignInPrompt
          title={t('orders.signInTitle')}
          body={t('orders.signInBody')}
          returnTo="/orders"
        />
      )}
    </TabScreen>
  );
}
