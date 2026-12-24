import { PayMethod } from '@freshcart/types';
import { OptionCard } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { CheckoutEvent, CheckoutState } from '../logic/machine';

import { cardPaymentsEnabled } from '@/lib/stripe';

type Props = {
  state: CheckoutState;
  send: (event: CheckoutEvent) => void;
  /** A card order is placed and waits for its payment, so card it stays (FC-26). */
  awaiting?: boolean;
};

/**
 * Step 3: how to pay (US-32). Card runs through Stripe PaymentSheet (FC-26) once the app has a
 * publishable key; cash is paid to the rider.
 */
export function PaymentStep({ state, send, awaiting = false }: Props) {
  const { t } = useTranslation();
  const cardReady = cardPaymentsEnabled();
  const why = (method: string): string | null => {
    if (awaiting && method !== 'card') return t('checkout.cardOrderPlaced');
    if (method === 'card' && !cardReady) return t('checkout.cardUnavailable');
    return null;
  };
  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="font-sans text-label text-ink">
        {t('checkout.paymentTitle')}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('checkout.paymentLabel')}
        className="gap-3"
      >
        {PayMethod.options.map((method) => {
          const reason = why(method);
          return (
            <OptionCard
              key={method}
              title={t(`checkout.${method}`)}
              description={t(`checkout.${method}Note`)}
              selected={state.payMethod === method}
              disabled={reason !== null}
              {...(reason === null ? {} : { disabledReason: reason })}
              onPress={() => send({ type: 'choosePayment', payMethod: method })}
            />
          );
        })}
      </View>
      {awaiting ? (
        <Text className="font-sans text-body text-ink-muted">{t('checkout.awaitingNote')}</Text>
      ) : null}
    </View>
  );
}
