import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { OrderDetailsScreen } from '@/features/orders/components/OrderDetailsScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Order details, pushed over the tabs (FC-30, docs/02 route tree). */
export default function OrderDetailsRoute() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('orderDetails.title') }} />
      <OrderDetailsScreen id={id} />
    </>
  );
}
