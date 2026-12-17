import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { TabLabelKey } from '../tabs';

import { tabRootScreenOptions } from '@/lib/navigation';

/**
 * The stack inside one tab. Its root gets the tab-root header, titled like the tab; screens
 * pushed inside the tab later (e.g. order details) get a back button.
 */
export function TabStack({ titleKey }: { titleKey: TabLabelKey }) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ ...tabRootScreenOptions, title: t(`tabs.${titleKey}`) }}
      />
    </Stack>
  );
}
