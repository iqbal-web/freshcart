import { ScrollView } from 'react-native';

import type { ReactNode } from 'react';

import { NetworkBanner } from '@/features/network/components/NetworkBanner';

/**
 * Scrolling body of a tab root. Automatic insets put content under the header and let the iOS
 * large title collapse as it scrolls. The offline banner sits at the top (US-15).
 */
export function TabScreen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-surface"
      contentContainerClassName="grow gap-6 px-gutter py-6"
    >
      <NetworkBanner />
      {children}
    </ScrollView>
  );
}
