import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { CartTotals } from '../logic/totals';

import { money } from '@/lib/money';

/** US-13: how much more to spend for free delivery, with a bar. */
export function FreeDeliveryProgress({ totals }: { totals: CartTotals }) {
  const { t } = useTranslation();
  const percent = Math.round(totals.freeDeliveryProgress * 100);
  const isFree = totals.freeDeliveryRemainingCents === 0;
  const label = isFree
    ? t('cart.freeDeliveryUnlocked')
    : t('cart.freeDeliveryRemaining', { amount: money(totals.freeDeliveryRemainingCents) });

  return (
    <View className="gap-2 rounded-xl bg-surface-soft px-4 py-3">
      <Text className="font-sans text-label text-ink">{label}</Text>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('cart.freeDeliveryProgress')}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        className="h-2 overflow-hidden rounded-full bg-line"
      >
        <View className="h-2 rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}
