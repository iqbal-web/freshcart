import { EmptyState } from '@freshcart/ui';
import { Clock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

/**
 * Step 2: when to deliver. The slot picker with live availability arrives with FC-24; until
 * then no slot can be chosen, so Continue stays disabled and the machine keeps payment closed.
 */
export function SlotStep() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={Clock}
      title={t('checkout.slotSoonTitle')}
      body={t('checkout.slotSoonBody')}
    />
  );
}
