/** What the network banner says (US-15). Pure, so every state is unit-tested. */
import type { BannerVariant } from '@freshcart/ui';

import i18n from '@/lib/i18n';

export type NetworkBanner = { variant: BannerVariant; message: string } | null;

export function bannerMessage({
  isOnline,
  queued,
  isSyncing,
}: {
  isOnline: boolean;
  /** Cart writes waiting for the network. */
  queued: number;
  /** Back online and still sending what was queued. */
  isSyncing: boolean;
}): NetworkBanner {
  if (!isOnline) {
    return {
      variant: 'offline',
      message:
        queued === 0
          ? i18n.t('network.offline')
          : i18n.t('network.offlineQueued', { count: queued }),
    };
  }
  if (isSyncing && queued > 0) {
    return { variant: 'syncing', message: i18n.t('network.syncing', { count: queued }) };
  }
  return null;
}
