import { Button, iconSize, spacing, useThemeColors } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayLabel, slotTime, storeDay } from '../logic/slots';

import { useAskForPushAfterOrder } from '@/features/notifications/usePush';
import { formatLocale, money } from '@/lib/money';

export type OrderPlacedParams = {
  /** The order's id, for Track order (FC-27). */
  id?: string | undefined;
  number?: string | undefined;
  /** Total in cents, as a string (route params are strings). */
  total?: string | undefined;
  startsAt?: string | undefined;
  endsAt?: string | undefined;
  /** 'card' when the order was paid by card (FC-26); otherwise it is paid in cash. */
  paid?: string | undefined;
};

const ORDER_NUMBER = /^FC-\d+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Shown in place of checkout once an order is placed (FC-25). The details come from the
 * place-order answer through route params and are checked here, since a link could carry
 * anything; whatever does not check out is left out. Cash is paid on delivery; a card order
 * says it is paid (FC-26). Track order opens live tracking in its place (FC-27). The first time,
 * it asks for permission to push this order's updates (FC-28).
 */
export function OrderPlacedScreen({
  id,
  number,
  total,
  startsAt,
  endsAt,
  paid,
}: OrderPlacedParams) {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const insets = useSafeAreaInsets();
  const locale = formatLocale();
  // Updates on this order as it moves (FC-28): asks for permission once, here.
  useAskForPushAfterOrder();

  const orderNumber = number && ORDER_NUMBER.test(number) ? number : null;
  const orderId = id && UUID.test(id) ? id : null;
  const cents = total && /^\d+$/.test(total) ? Number(total) : null;
  const slot =
    startsAt && endsAt && !Number.isNaN(Date.parse(startsAt)) && !Number.isNaN(Date.parse(endsAt))
      ? { startsAt, endsAt }
      : null;
  const when = slot
    ? t('orderPlaced.when', {
        day: dayLabel(storeDay(new Date(slot.startsAt)), storeDay(), locale, {
          today: t('checkout.today'),
          tomorrow: t('checkout.tomorrow'),
        }),
        time: slotTime(slot, locale),
      })
    : null;

  return (
    <View
      className="flex-1 justify-between bg-surface px-gutter pt-8"
      style={{ paddingBottom: insets.bottom + spacing[4] }}
    >
      <View className="items-center gap-4">
        <CircleCheck
          size={iconSize.illustration}
          color={palette.brand}
          strokeWidth={iconSize.strokeWidth}
        />
        <Text accessibilityRole="header" className="text-center font-sans text-headline text-ink">
          {t('orderPlaced.heading')}
        </Text>
        {orderNumber ? (
          <Text className="font-sans text-label text-ink">
            {t('orderPlaced.number', { number: orderNumber })}
          </Text>
        ) : null}
        {when ? <Text className="text-center font-sans text-body text-ink">{when}</Text> : null}
        {cents !== null ? (
          <Text className="text-center font-sans text-body text-ink-muted">
            {t(paid === 'card' ? 'orderPlaced.paidCard' : 'orderPlaced.payCash', {
              total: money(cents),
            })}
          </Text>
        ) : null}
      </View>

      <View className="gap-3">
        {orderId ? (
          <Button
            label={t('orderPlaced.track')}
            fullWidth
            onPress={() =>
              router.replace({ pathname: '/orders/[id]/track', params: { id: orderId } })
            }
          />
        ) : (
          <Button
            label={t('orderPlaced.viewOrders')}
            fullWidth
            onPress={() => router.navigate('/orders')}
          />
        )}
        <Button
          label={t('orderPlaced.keepShopping')}
          variant="secondary"
          fullWidth
          onPress={() => router.navigate('/')}
        />
      </View>
    </View>
  );
}
