import { Button, EmptyState, Skeleton, sizes, spacing, useThemeColors } from '@freshcart/ui';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { CloudOff, ReceiptText } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';

import type { OrderSummary } from '@freshcart/types';

import { useOrders } from '../hooks/useOrders';
import { useReorder } from '../hooks/useReorder';
import { isActive, placedAt } from '../logic/orders';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { formatLocale, money } from '@/lib/money';

/**
 * Orders tab (FC-30, US-42): the shopper's orders, newest first, loading more on scroll and
 * refreshed by pulling down. A current order is marked Live and opens its tracking; a past one
 * can be reordered (US-44); every order opens its details. Guests are asked to sign in (US-A6).
 */
export function OrdersScreen() {
  const { t } = useTranslation();
  const { status } = useSession();
  if (status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title={t('orders.signInTitle')}
          body={t('orders.signInBody')}
          returnTo="/orders"
        />
      </TabScreen>
    );
  }
  return <OrderHistory />;
}

function OrderHistory() {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const orders = useOrders();
  const items = orders.data?.pages.flatMap((p) => p.orders) ?? [];

  const empty = orders.isPending ? (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('orders.loading')}
      className="gap-3"
    >
      <Skeleton className="h-button-lg w-full rounded-xl" />
      <Skeleton className="h-button-lg w-full rounded-xl" />
    </View>
  ) : orders.isError ? (
    <EmptyState
      icon={CloudOff}
      title={t('orders.loadError')}
      body={t('common.checkConnection')}
      action={{ label: t('common.tryAgain'), onPress: () => void orders.refetch() }}
    />
  ) : (
    <EmptyState
      icon={ReceiptText}
      title={t('orders.emptyTitle')}
      body={t('orders.emptyBody')}
      action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
    />
  );

  return (
    <FlashList
      data={items}
      keyExtractor={(o) => o.id}
      renderItem={({ item }) => (
        <View className="pb-3">
          <OrderCard order={item} />
        </View>
      )}
      ListHeaderComponent={
        <View className="pb-3">
          <NetworkBanner />
        </View>
      }
      ListEmptyComponent={empty}
      ListFooterComponent={
        orders.isFetchingNextPage ? (
          <ActivityIndicator
            accessibilityLabel={t('orders.loadingMore')}
            color={palette.brand}
            className="py-4"
          />
        ) : null
      }
      onEndReached={() => {
        if (orders.hasNextPage && !orders.isFetchingNextPage) void orders.fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      refreshControl={
        <RefreshControl
          refreshing={orders.isRefetching && !orders.isFetchingNextPage}
          onRefresh={() => void orders.refetch()}
          tintColor={palette.brand}
          colors={[palette.brand]}
        />
      }
      // Lets the iOS large title collapse as the list scrolls (docs/05 §3).
      contentInsetAdjustmentBehavior="automatic"
      // FlashList is not a NativeWind component, so it takes token values as styles.
      style={{ flex: 1, backgroundColor: palette.surface }}
      contentContainerStyle={{ paddingHorizontal: sizes.gutter, paddingVertical: spacing[6] }}
    />
  );
}

/**
 * One order: number, state, when, size and total, then Details, and Track order while it is
 * live or Reorder once it is over (US-42).
 */
function OrderCard({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const router = useRouter();
  const live = isActive(order.status);
  const reordering = useReorder();
  const state = t(`orders.status.${order.status}`);
  const when = placedAt(order.createdAt, formatLocale());
  const size = t('tracking.summary', { count: order.itemCount, total: money(order.totalCents) });
  const number = t('tracking.orderNumber', { number: order.number });

  return (
    <View className="gap-3 rounded-xl border border-line bg-surface p-4">
      <View
        accessible
        accessibilityLabel={[number, live ? t('tracking.live') : null, state, when, size]
          .filter(Boolean)
          .join(', ')}
        className="gap-1"
      >
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 font-sans text-label text-ink">{number}</Text>
          {live ? (
            <Text className="rounded-full bg-brand px-3 py-1 font-sans text-caption text-on-brand">
              {t('tracking.live')}
            </Text>
          ) : null}
        </View>
        <Text className="font-sans text-body text-ink">{state}</Text>
        <Text className="font-sans text-caption text-ink-muted">{`${when} · ${size}`}</Text>
      </View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button
            label={t('orders.details')}
            accessibilityHint={number}
            variant="secondary"
            fullWidth
            onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
          />
        </View>
        {live ? (
          <View className="flex-1">
            <Button
              label={t('orderPlaced.track')}
              accessibilityHint={number}
              fullWidth
              onPress={() =>
                router.push({ pathname: '/orders/[id]/track', params: { id: order.id } })
              }
            />
          </View>
        ) : (
          <View className="flex-1">
            <Button
              label={t('orders.reorder.label')}
              accessibilityHint={number}
              fullWidth
              loading={reordering.isPending}
              onPress={() => reordering.mutate(order.id)}
            />
          </View>
        )}
      </View>
    </View>
  );
}
