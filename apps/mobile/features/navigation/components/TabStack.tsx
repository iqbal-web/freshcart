import { Stack } from 'expo-router';

import { tabRootScreenOptions } from '@/lib/navigation';

/**
 * The stack inside one tab. Its root gets the tab-root header; screens pushed inside the tab
 * later (e.g. order details) get a back button.
 */
export function TabStack({ title }: { title: string }) {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ ...tabRootScreenOptions, title }} />
    </Stack>
  );
}
