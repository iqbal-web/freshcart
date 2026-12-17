import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AddAddressScreen } from '@/features/addresses/components/AddAddressScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** New address, pushed over the address list (docs/05 §3 pushed screens). */
export default function NewAddressRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('addresses.addTitle') }} />
      <AddAddressScreen />
    </>
  );
}
