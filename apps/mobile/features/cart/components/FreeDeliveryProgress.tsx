import { formatMoney } from '@freshcart/ui';
import { Text, View } from 'react-native';

import type { CartTotals } from '../logic/totals';

/** US-13: how much more to spend for free delivery, with a bar. */
export function FreeDeliveryProgress({ totals }: { totals: CartTotals }) {
  const percent = Math.round(totals.freeDeliveryProgress * 100);
  const isFree = totals.freeDeliveryRemainingCents === 0;
  const label = isFree
    ? 'Free delivery unlocked'
    : `Add ${formatMoney(totals.freeDeliveryRemainingCents)} for free delivery`;

  return (
    <View className="gap-2 rounded-xl bg-surface-soft px-4 py-3">
      <Text className="font-sans text-label text-ink">{label}</Text>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Free delivery progress"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        className="h-2 overflow-hidden rounded-full bg-line"
      >
        <View className="h-2 rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}
