import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { OrdersScreen } from '@/features/orders/components/OrdersScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/**
 * Order history opened from Account (FC-33, US-51): the same screen as the Orders tab, pushed
 * inside the Account tab, so it has a back button to Account and the Account tab stays selected.
 */
export default function AccountOrdersRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('account.orderHistory') }} />
      <OrdersScreen />
    </>
  );
}
