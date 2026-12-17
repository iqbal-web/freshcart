import { Banner, Chip, EmptyState, OptionCard, Skeleton } from '@freshcart/ui';
import { CalendarX, CloudOff } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import type { Slot } from '@freshcart/types';

import { useSlots } from '../hooks/useSlots';
import {
  dayLabel,
  deliveryDays,
  FEW_SPOTS,
  isBookable,
  slotTime,
  storeDay,
  upcoming,
} from '../logic/slots';

import type { CheckoutEvent, CheckoutState } from '../logic/machine';

import { formatLocale } from '@/lib/money';

type Props = { state: CheckoutState; send: (event: CheckoutEvent) => void };

/** Slots side by side, two to a row (docs/05: slots in a two-column grid). */
const pairs = (slots: Slot[]): [Slot, Slot | undefined][] =>
  slots.flatMap((s, i): [Slot, Slot | undefined][] => (i % 2 === 0 ? [[s, slots[i + 1]]] : []));

/**
 * Step 2: when to deliver (US-31). A row of days on the store's clock, then that day's slots.
 * Full slots stay in place, disabled and announced as Full. Opens on the day of the slot already
 * chosen, so a resumed checkout shows it.
 */
export function SlotStep({ state, send }: Props) {
  const { t } = useTranslation();
  const locale = formatLocale();
  const today = storeDay();
  const days = deliveryDays(today);
  const [picked, setPicked] = useState<string | null>(null);
  // A day the shopper tapped, else the chosen slot's day while it is still offered, else today.
  const day =
    picked ?? (state.slotDay !== null && days.includes(state.slotDay) ? state.slotDay : today);
  const slots = useSlots(day);
  const words = { today: t('checkout.today'), tomorrow: t('checkout.tomorrow') };

  const list = slots.data ? upcoming(slots.data) : undefined;
  // The chosen slot is on this day but has filled up or started since it was picked.
  const taken =
    list !== undefined &&
    state.slotDay === day &&
    state.slotId !== null &&
    !isBookable(list, state.slotId);

  return (
    <View className="gap-4">
      <Text accessibilityRole="header" className="font-sans text-label text-ink">
        {t('checkout.slotTitle')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t('checkout.dayLabel')}
        contentContainerClassName="gap-2"
      >
        {days.map((d) => (
          <Chip
            key={d}
            label={dayLabel(d, today, locale, words)}
            selected={d === day}
            onPress={() => setPicked(d)}
          />
        ))}
      </ScrollView>

      {taken ? <Banner variant="info" message={t('checkout.slotTaken')} /> : null}

      {list === undefined ? (
        slots.isError ? (
          <EmptyState
            icon={CloudOff}
            title={t('checkout.slotsLoadError')}
            body={t('common.checkConnection')}
            action={{ label: t('common.tryAgain'), onPress: () => void slots.refetch() }}
          />
        ) : (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('checkout.slotsLoading')}
            className="gap-3"
          >
            <Skeleton className="h-touch w-full rounded-xl" />
            <Skeleton className="h-touch w-full rounded-xl" />
          </View>
        )
      ) : list.length === 0 ? (
        <EmptyState
          icon={CalendarX}
          title={t('checkout.noSlotsTitle')}
          body={t('checkout.noSlotsBody')}
        />
      ) : (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('checkout.slotLabel')}
          className="gap-3"
        >
          {pairs(list).map(([a, b]) => (
            <View key={a.id} className="flex-row gap-3">
              <SlotCard slot={a} day={day} state={state} send={send} />
              {b ? (
                <SlotCard slot={b} day={day} state={state} send={send} />
              ) : (
                <View className="flex-1" />
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function SlotCard({ slot, day, state, send }: Props & { slot: Slot; day: string }) {
  const { t } = useTranslation();
  const full = slot.remaining === 0;
  return (
    <View className="flex-1">
      <OptionCard
        title={slotTime(slot, formatLocale())}
        description={
          full
            ? undefined
            : slot.remaining <= FEW_SPOTS
              ? t('checkout.spotsLeft', { count: slot.remaining })
              : t('checkout.available')
        }
        selected={slot.id === state.slotId}
        disabled={full}
        disabledReason={t('checkout.full')}
        onPress={() => send({ type: 'chooseSlot', slotId: slot.id, day })}
      />
    </View>
  );
}
