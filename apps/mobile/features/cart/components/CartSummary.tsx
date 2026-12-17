import { formatMoney } from '@freshcart/ui';
import { Text, View } from 'react-native';

import type { CartTotals } from '../logic/totals';

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const text = strong ? 'text-label text-ink' : 'text-body text-ink-muted';
  return (
    <View accessible className="flex-row justify-between">
      <Text className={`font-sans ${text}`}>{label}</Text>
      <Text className={`font-sans ${text}`}>{value}</Text>
    </View>
  );
}

/** Subtotal, discount, delivery and total; every figure from computeTotals. */
export function CartSummary({ totals }: { totals: CartTotals }) {
  return (
    <View className="gap-2">
      <Row
        label={`Subtotal (${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`}
        value={formatMoney(totals.subtotalCents)}
      />
      {totals.coupon.kind === 'applied' ? (
        <Row
          label={`Discount (${totals.coupon.code})`}
          value={`−${formatMoney(totals.discountCents)}`}
        />
      ) : null}
      <Row
        label="Delivery"
        value={totals.deliveryFeeCents === 0 ? 'Free' : formatMoney(totals.deliveryFeeCents)}
      />
      <Row label="Total" value={formatMoney(totals.totalCents)} strong />
    </View>
  );
}
