import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AddAddressScreen } from '@/features/addresses/components/AddAddressScreen';
import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { pushedScreenOptions } from '@/lib/navigation';

/**
 * Edit an address (FC-32), pushed over the tabs from the address list. It opens from the saved
 * list, so the address is in the cache; one that has gone (deleted elsewhere) shows nothing.
 */
export default function EditAddressRoute() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const address = useAddresses().data?.find((a) => a.id === id);
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('addresses.editTitle') }} />
      {address ? <AddAddressScreen key={address.id} address={address} /> : null}
    </>
  );
}
