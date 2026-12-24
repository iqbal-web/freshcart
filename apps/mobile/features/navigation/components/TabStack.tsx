import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { TabLabelKey } from '../tabs';

import { backTitleOptions, tabRootScreenOptions } from '@/lib/navigation';

/**
 * The stack inside one tab. Its root gets the tab-root header, titled like the tab; screens
 * pushed inside the tab (e.g. Orders from Account) get a back button, labelled in the app's
 * language (FC-33).
 */
export function TabStack({ titleKey }: { titleKey: TabLabelKey }) {
  const { t } = useTranslation();
  return (
    <Stack screenOptions={backTitleOptions(t('common.back'))}>
      <Stack.Screen
        name="index"
        options={{ ...tabRootScreenOptions, title: t(`tabs.${titleKey}`) }}
      />
    </Stack>
  );
}
