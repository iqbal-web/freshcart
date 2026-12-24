import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { CartTotals } from '../logic/totals';

import { money } from '@/lib/money';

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
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <Row
        label={t('cart.subtotal', { count: totals.itemCount })}
        value={money(totals.subtotalCents)}
      />
      {totals.coupon.kind === 'applied' ? (
        <Row
          label={t('cart.discount', { code: totals.coupon.code })}
          value={`−${money(totals.discountCents)}`}
        />
      ) : null}
      <Row
        label={t('cart.delivery')}
        value={totals.deliveryFeeCents === 0 ? t('cart.free') : money(totals.deliveryFeeCents)}
      />
      <Row label={t('cart.total')} value={money(totals.totalCents)} strong />
    </View>
  );
}
