import { PayMethod } from '@freshcart/types';
import { OptionCard } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { CheckoutEvent, CheckoutState } from '../logic/machine';

type Props = { state: CheckoutState; send: (event: CheckoutEvent) => void };

/** Step 3: how to pay (US-32). Cash for now; card runs through Stripe PaymentSheet from FC-26. */
export function PaymentStep({ state, send }: Props) {
  const { t } = useTranslation();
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
        {PayMethod.options.map((method) => (
          <OptionCard
            key={method}
            title={t(`checkout.${method}`)}
            description={t(`checkout.${method}Note`)}
            selected={state.payMethod === method}
            // Card runs through Stripe PaymentSheet from FC-26 (ADR-037).
            disabled={method === 'card'}
            disabledReason={t('checkout.cardSoon')}
            onPress={() => send({ type: 'choosePayment', payMethod: method })}
          />
        ))}
      </View>
    </View>
  );
}
