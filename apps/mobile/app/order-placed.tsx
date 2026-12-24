import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import {
  OrderPlacedScreen,
  type OrderPlacedParams,
} from '@/features/checkout/components/OrderPlacedScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/**
 * Order placed (FC-25), shown in place of checkout. There is no way back into a finished
 * checkout: no back button or swipe; the screen's own buttons lead on.
 */
export default function OrderPlacedRoute() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<Required<OrderPlacedParams>>();
  return (
    <>
      <Stack.Screen
        options={{
          ...pushedScreenOptions,
          title: t('orderPlaced.title'),
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <OrderPlacedScreen {...params} />
    </>
  );
}
