import { Skeleton } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CardSkeleton } from '@/features/catalog/components/CardSkeleton';

/**
 * First-load placeholder in the shape of Home (docs/05: skeletons on first load only). Screen
 * readers hear one "Loading groceries" instead of a list of empty shapes.
 */
export function HomeSkeleton() {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('home.loading')}
      className="gap-6"
    >
      <View className="flex-row gap-2">
        <Skeleton className="h-touch w-1/4 rounded-full" />
        <Skeleton className="h-touch w-1/4 rounded-full" />
        <Skeleton className="h-touch w-1/4 rounded-full" />
      </View>
      <Skeleton shape="text" className="w-1/2" />
      <View className="flex-row gap-3 overflow-hidden">
        <CardSkeleton className="w-rail-card" />
        <CardSkeleton className="w-rail-card" />
        <CardSkeleton className="w-rail-card" />
      </View>
      <Skeleton shape="text" className="w-1/2" />
      <View className="flex-row gap-3">
        <CardSkeleton className="flex-1" />
        <CardSkeleton className="flex-1" />
      </View>
    </View>
  );
}
