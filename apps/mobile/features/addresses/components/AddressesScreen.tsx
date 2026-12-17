import { Button, EmptyState, OptionCard, Skeleton } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { CloudOff, MapPin, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useAddresses, useSetDefaultAddress } from '../hooks/useAddresses';
import { addressSummary } from '../logic/addresses';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { TabScreen } from '@/features/navigation/components/TabScreen';

/**
 * Saved addresses (FC-22), opened from Account. Choosing a card makes it the default, which
 * checkout preselects. "Add address" opens the map and form.
 */
export function AddressesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { status } = useSession();
  const addresses = useAddresses();
  const setDefault = useSetDefaultAddress();

  if (status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title={t('addresses.signInTitle')}
          body={t('addresses.signInBody')}
          returnTo="/account/addresses"
        />
      </TabScreen>
    );
  }

  const list = addresses.data;
  const addNew = () => router.push('/account/addresses/new');
  return (
    <TabScreen>
      {list === undefined ? (
        addresses.isError ? (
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
        )
      ) : list.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={t('addresses.emptyTitle')}
          body={t('addresses.emptyBody')}
          action={{ label: t('addresses.add'), onPress: addNew }}
        />
      ) : (
        <View className="gap-3">
          <Text className="font-sans text-caption text-ink-muted">
            {t('addresses.defaultNote')}
          </Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('addresses.defaultLabel')}
            className="gap-3"
          >
            {list.map((a) => (
              <OptionCard
                key={a.id}
                title={a.label}
                description={addressSummary(a)}
                selected={a.isDefault}
                onPress={() => {
                  if (!a.isDefault) setDefault.mutate(a.id);
                }}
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
      )}
    </TabScreen>
  );
}
