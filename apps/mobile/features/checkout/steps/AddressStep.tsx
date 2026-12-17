import { Button, EmptyState, OptionCard, Skeleton } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { CloudOff, MapPin, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { CheckoutEvent, CheckoutState } from '../logic/machine';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { addressSummary } from '@/features/addresses/logic/addresses';

type Props = { state: CheckoutState; send: (event: CheckoutEvent) => void };

/**
 * Step 1: where to deliver. The default address is chosen for the shopper (FC-22), and again
 * if the one in the draft has since been removed.
 */
export function AddressStep({ state, send }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const addresses = useAddresses();
  const list = addresses.data;

  useEffect(() => {
    if (!list?.length || list.some((a) => a.id === state.addressId)) return;
    const pick = list.find((a) => a.isDefault) ?? list[0];
    if (pick) send({ type: 'chooseAddress', addressId: pick.id });
  }, [list, state.addressId, send]);

  const addNew = () => router.push('/addresses/new');

  if (list === undefined) {
    return addresses.isError ? (
      <EmptyState
        icon={CloudOff}
        title={t('addresses.loadError')}
        body={t('common.checkConnection')}
        action={{ label: t('common.tryAgain'), onPress: () => void addresses.refetch() }}
      />
    ) : (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('addresses.loading')}
        className="gap-3"
      >
        <Skeleton className="h-touch w-full rounded-xl" />
        <Skeleton className="h-touch w-full rounded-xl" />
      </View>
    );
  }

  if (list.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title={t('checkout.noAddressTitle')}
        body={t('checkout.noAddressBody')}
        action={{ label: t('addresses.add'), onPress: addNew }}
      />
    );
  }

  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="font-sans text-label text-ink">
        {t('checkout.addressTitle')}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('checkout.addressLabel')}
        className="gap-3"
      >
        {list.map((a) => (
          <OptionCard
            key={a.id}
            title={a.label}
            description={addressSummary(a)}
            selected={a.id === state.addressId}
            onPress={() => send({ type: 'chooseAddress', addressId: a.id })}
          />
        ))}
      </View>
      <Button
        label={t('addresses.add')}
        icon={Plus}
        variant="secondary"
        onPress={addNew}
        fullWidth
      />
    </View>
  );
}
