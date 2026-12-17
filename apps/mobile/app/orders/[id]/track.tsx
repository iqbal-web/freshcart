import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TrackingScreen } from '@/features/orders/components/TrackingScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Order tracking, pushed over the tabs (FC-27, docs/02 route tree). */
export default function TrackOrderRoute() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('tracking.title') }} />
      <TrackingScreen id={id} />
    </>
  );
}
