import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AddressesScreen } from '@/features/addresses/components/AddressesScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Saved addresses, pushed inside the Account tab, so it has a back button (docs/05 §3). */
export default function AddressesRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('addresses.title') }} />
      <AddressesScreen />
    </>
  );
}
