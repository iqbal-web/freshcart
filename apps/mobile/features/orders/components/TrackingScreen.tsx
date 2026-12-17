import { Button, EmptyState, Skeleton, Timeline } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Check, CircleX, CloudOff, PackageX } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, Text, View } from 'react-native';

import type { TrackedOrder } from '@freshcart/types';

import { useOrder, useOrderEvents } from '../hooks/useTracking';
import {
  type Arrival,
  arrivalOf,
  currentStatus,
  itemCount,
  progressOf,
  TRACKING_STEPS,
} from '../logic/tracking';

import { useSession } from '@/features/auth/session';
import { isAwaitingPayment, useCheckoutDraft } from '@/features/checkout/draftStore';
import { dayLabel, slotTime, STORE_TIME_ZONE, storeDay } from '@/features/checkout/logic/slots';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { formatLocale, money } from '@/lib/money';

/**
 * Live order tracking (FC-27, US-40, ADR-039): when the order arrives, a five-step timeline that
 * moves as its events arrive over Realtime, and what was ordered. Screen readers hear each new
 * status as it happens. A card order still waiting for payment offers Finish paying (FC-26); a
 * cancelled one says so instead of showing the timeline.
 */
export function TrackingScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const order = useOrder(id);
  const events = useOrderEvents(id);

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
  if (!order.data) {
    return order.isError ? (
      <Centered>
        <EmptyState
          icon={CloudOff}
          title={t('tracking.loadError')}
          body={t('common.checkConnection')}
          action={{ label: t('common.tryAgain'), onPress: () => void order.refetch() }}
        />
      </Centered>
    ) : (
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
  return <Tracking order={order.data} events={events.data ?? []} />;
}

function Tracking({
  order,
  events,
}: {
  order: TrackedOrder;
  events: NonNullable<ReturnType<typeof useOrderEvents>['data']>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const userId = session.status === 'signedIn' ? session.session.user.id : null;
  const awaiting = useCheckoutDraft((s) => isAwaitingPayment(s.draft, userId));
  const status = currentStatus(order, events);
  const progress = progressOf(status);
  const card = order.payMethod === 'card';

  const steps = TRACKING_STEPS.map((step) => {
    const key = step === 'confirmed' ? (card ? 'paid' : 'confirmed') : step;
    return {
      title: t(`tracking.steps.${key}`),
      detail: t(`tracking.details.${key}`),
    };
  });

  // Screen readers hear each status the order moves to while the screen is open.
  const shown = useRef(status);
  useEffect(() => {
    if (shown.current === status) return;
    shown.current = status;
    const now = progressOf(status);
    AccessibilityInfo.announceForAccessibility(
      now ? (steps[now.current]?.title ?? '') : t('tracking.cancelledTitle'),
    );
  }, [status, steps, t]);

  if (!progress) {
    return (
      <Centered>
        <EmptyState
          icon={CircleX}
          title={t('tracking.cancelledTitle')}
          body={t(card ? 'tracking.cancelledCard' : 'tracking.cancelledBody', {
            number: order.number,
          })}
          action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
        />
      </Centered>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-6 px-gutter py-6"
    >
      <NetworkBanner />
      <ArrivalCard
        order={order}
        arrival={arrivalOf(order, events, status)}
        live={!progress.finished}
      />

      {status === 'pending_payment' && awaiting ? (
        <Button
          label={t('checkout.finishPaying')}
          fullWidth
          onPress={() => router.push('/checkout')}
        />
      ) : null}

      <View className="gap-3">
        <Text accessibilityRole="header" className="font-sans text-label text-ink">
          {t('tracking.progressTitle')}
        </Text>
        <Timeline
          steps={steps}
          current={progress.current}
          finished={progress.finished}
          label={t('tracking.progressLabel')}
          stateLabels={{
            done: t('tracking.state.done'),
            current: t('tracking.state.current'),
            upcoming: t('tracking.state.upcoming'),
          }}
          icon={Check}
        />
      </View>

      <View className="gap-1 rounded-lg border border-line p-4">
        <Text className="font-sans text-label text-ink">
          {t('tracking.summary', { count: itemCount(order), total: money(order.totalCents) })}
        </Text>
        <Text className="font-sans text-caption text-ink-muted">
          {t(card ? 'tracking.payCard' : 'tracking.payCash')}
        </Text>
      </View>
    </ScrollView>
  );
}

/** The green card on top: when the order arrives, for which order and where. */
function ArrivalCard({
  order,
  arrival,
  live,
}: {
  order: TrackedOrder;
  arrival: Arrival;
  live: boolean;
}) {
  const { t } = useTranslation();
  const locale = formatLocale();
  const { heading, value } = arrivalText(arrival, locale, t);
  const where = order.address ? ` · ${order.address.label}` : '';

  return (
    <View accessible className="gap-1 rounded-xl bg-brand p-5">
      {live ? (
        <Text className="self-start rounded-full border border-on-brand px-3 py-1 font-sans text-caption text-on-brand">
          {t('tracking.live')}
        </Text>
      ) : null}
      <Text className="pt-2 font-sans text-caption text-on-brand">{heading}</Text>
      <Text className="font-sans text-headline text-on-brand">{value}</Text>
      <Text className="font-sans text-caption text-on-brand">
        {t('tracking.orderNumber', { number: order.number })}
        {where}
      </Text>
    </View>
  );
}

type T = ReturnType<typeof useTranslation>['t'];

function arrivalText(arrival: Arrival, locale: string, t: T): { heading: string; value: string } {
  const clock = (iso: string, minutes: boolean) =>
    new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      ...(minutes ? { minute: '2-digit' } : {}),
      timeZone: STORE_TIME_ZONE,
    }).format(new Date(iso));
  switch (arrival.kind) {
    case 'window': {
      const day = dayLabel(storeDay(new Date(arrival.startsAt)), storeDay(), locale, {
        today: t('checkout.today'),
        tomorrow: t('checkout.tomorrow'),
      });
      return {
        heading: t('tracking.arriving'),
        value: t('tracking.window', { day, time: slotTime(arrival, locale) }),
      };
    }
    case 'by':
      return {
        heading: t('tracking.onItsWay'),
        value: t('tracking.by', { time: clock(arrival.endsAt, false) }),
      };
    case 'delivered':
      return {
        heading: t('tracking.deliveredHeading'),
        value: arrival.at ? clock(arrival.at, true) : t('tracking.steps.delivered'),
      };
    case 'cancelled':
      return { heading: '', value: t('tracking.cancelledTitle') };
  }
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View className="flex-1 justify-center bg-surface">{children}</View>;
}
