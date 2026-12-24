import { onlineManager, useMutationState } from '@tanstack/react-query';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { bannerMessage, type NetworkBanner } from './bannerMessage';

import { SET_ACCOUNT_CART_QTY } from '@/features/cart/mutationKeys';

/** Whether TanStack Query thinks the device is online (lib/network.ts feeds it NetInfo). */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}

/** Account cart writes not yet confirmed by the server: paused offline, or replaying. */
export function useQueuedCartChanges(): number {
  return useMutationState({
    filters: { mutationKey: SET_ACCOUNT_CART_QTY, status: 'pending' },
  }).length;
}

/**
 * The banner to show, if any. "Syncing" shows only after being offline, so an ordinary tap
 * online never flashes it.
 */
export function useNetworkBanner(): NetworkBanner {
  // Re-renders on a language change, so the message below is read again in the new language.
  useTranslation();
  const isOnline = useIsOnline();
  const queued = useQueuedCartChanges();
  const [wasOffline, setWasOffline] = useState(!isOnline);

  // Adjusting state during render (React's documented pattern): remember an offline spell
  // until its queue has drained.
  if (!isOnline && !wasOffline) setWasOffline(true);
  if (isOnline && wasOffline && queued === 0) setWasOffline(false);

  return bannerMessage({ isOnline, queued, isSyncing: isOnline && wasOffline });
}
