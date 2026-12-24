import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CheckoutScreen } from '@/features/checkout/components/CheckoutScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/**
 * Checkout, pushed over the tabs from the cart (docs/05 §3 pushed screens). One route for all
 * three steps: the step lives in the draft, so a resumed checkout still steps back in order
 * (ADR-035).
 */
export default function CheckoutRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('checkout.title') }} />
      <CheckoutScreen />
    </>
  );
}
