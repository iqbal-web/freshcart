import { Button } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import type { OrderItem, TrackedOrder } from '@freshcart/types';

import { useReorder } from '../hooks/useReorder';
import { deliveryDay, isActive, lineTotalCents, placedAt } from '../logic/orders';
import { itemCount } from '../logic/tracking';

import { OrderGate } from './OrderGate';

import type { ReactNode } from 'react';

import { slotTime } from '@/features/checkout/logic/slots';
import { showToast } from '@/features/feedback/toastStore';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { formatLocale, money } from '@/lib/money';

/**
 * One past or current order, line by line (FC-30, US-43): what was bought at the price paid,
 * the totals as charged, when and where it was delivered, and how it was paid. Track order while
 * it is on its way; Reorder puts it back in the cart (US-44).
 */
export function OrderDetailsScreen({ id }: { id: string }) {
  return <OrderGate id={id}>{(order) => <Details order={order} />}</OrderGate>;
}

function Details({ order }: { order: TrackedOrder }) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = formatLocale();
  const reordering = useReorder();

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-6 px-gutter py-6"
    >
      <NetworkBanner />
      <View accessible className="gap-1">
        <Text accessibilityRole="header" className="font-sans text-headline text-ink">
          {t('tracking.orderNumber', { number: order.number })}
        </Text>
        <Text className="font-sans text-label text-ink">{t(`orders.status.${order.status}`)}</Text>
        <Text className="font-sans text-caption text-ink-muted">
          {t('orderDetails.placed', { date: placedAt(order.createdAt, locale) })}
        </Text>
      </View>
      {isActive(order.status) ? (
        <Button
          label={t('orderPlaced.track')}
          fullWidth
          onPress={() => router.push({ pathname: '/orders/[id]/track', params: { id: order.id } })}
        />
      ) : null}
      <Button
        label={t('orders.reorder.label')}
        variant={isActive(order.status) ? 'secondary' : 'primary'}
        fullWidth
        loading={reordering.isPending}
        onPress={() => reordering.mutate(order.id)}
      />

      <Section title={t('orderDetails.items')} note={t('orderDetails.pricesPaid')}>
        {order.items.map((item) => (
          <Line key={item.productId} item={item} />
        ))}
      </Section>

      <View className="gap-2 border-t border-line pt-4">
        <Row
          label={t('cart.subtotal', { count: itemCount(order) })}
          value={money(order.subtotalCents)}
        />
        {order.discountCents > 0 ? (
          <Row
            label={t('cart.discount', { code: order.couponCode ?? '' })}
            value={`−${money(order.discountCents)}`}
          />
        ) : null}
        <Row
          label={t('cart.delivery')}
          value={order.deliveryFeeCents === 0 ? t('cart.free') : money(order.deliveryFeeCents)}
        />
        <Row label={t('cart.total')} value={money(order.totalCents)} strong />
      </View>

      <Section title={t('orderDetails.delivery')}>
        <Text className="font-sans text-body text-ink">
          {`${deliveryDay(order.slot.startsAt, locale)}, ${slotTime(order.slot, locale)}`}
        </Text>
        <Text className="font-sans text-body text-ink-muted">
          {order.address
            ? `${order.address.label} · ${order.address.line1}`
            : t('orderDetails.addressGone')}
        </Text>
      </Section>

      <Section title={t('orderDetails.payment')}>
        <Text className="font-sans text-body text-ink">
          {t(order.payMethod === 'card' ? 'checkout.card' : 'checkout.cash')}
        </Text>
      </Section>

      <Button
        label={t('orderDetails.getHelp')}
        variant="secondary"
        fullWidth
        onPress={() =>
          showToast({ message: t('orderDetails.helpComingSoon', { number: order.number }) })
        }
      />
    </ScrollView>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text accessibilityRole="header" className="font-sans text-label text-ink">
          {title}
        </Text>
        {note ? <Text className="font-sans text-caption text-ink-muted">{note}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** "Organic Whole milk · 1 L", "3 × $1.79" and the line's total, read as one. */
function Line({ item }: { item: OrderItem }) {
  const { t } = useTranslation();
  const each = t('orderDetails.line', { qty: item.qty, price: money(item.unitPriceCents) });
  const total = money(lineTotalCents(item));
  return (
    <View
      accessible
      accessibilityLabel={`${item.name}, ${item.unit}, ${each}, ${total}`}
      className="flex-row items-start gap-3"
    >
      <View className="flex-1 gap-1">
        <Text className="font-sans text-body text-ink">{item.name}</Text>
        <Text className="font-sans text-caption text-ink-muted">{`${item.unit} · ${each}`}</Text>
      </View>
      <Text className="font-sans text-body text-ink">{total}</Text>
    </View>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const text = strong ? 'text-label text-ink' : 'text-body text-ink-muted';
  return (
    <View accessible className="flex-row justify-between">
      <Text className={`font-sans ${text}`}>{label}</Text>
      <Text className={`font-sans ${text}`}>{value}</Text>
    </View>
  );
}
