import { EmptyState, Skeleton } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { CloudOff, PackageX } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { TrackedOrder } from '@freshcart/types';

import { useOrder } from '../hooks/useTracking';

import type { ReactNode } from 'react';

/**
 * One order for a screen (tracking FC-27, details FC-30): renders `children` once it is read,
 * and otherwise says it does not exist (or is not yours), could not be read, or is loading.
 */
export function OrderGate({
  id,
  children,
}: {
  id: string;
  children: (order: TrackedOrder) => ReactNode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const order = useOrder(id);

  if (order.data === null) {
    return (
      <Centered>
        <EmptyState
          icon={PackageX}
          title={t('tracking.goneTitle')}
          body={t('tracking.goneBody')}
          action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
        />
      </Centered>
    );
  }
  if (order.data) return children(order.data);
  if (order.isError) {
    return (
      <Centered>
        <EmptyState
          icon={CloudOff}
          title={t('tracking.loadError')}
          body={t('common.checkConnection')}
          action={{ label: t('common.tryAgain'), onPress: () => void order.refetch() }}
        />
      </Centered>
    );
  }
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('tracking.loading')}
      className="flex-1 gap-4 bg-surface px-gutter py-6"
    >
      <Skeleton className="h-button-lg w-full" />
      <Skeleton shape="text" className="w-3/4" />
      <Skeleton shape="text" className="w-1/2" />
    </View>
  );
}

export function Centered({ children }: { children: ReactNode }) {
  return <View className="flex-1 justify-center bg-surface">{children}</View>;
}
