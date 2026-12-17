/** What the network banner says (US-15). Pure, so every state is unit-tested. */
import type { BannerVariant } from '@freshcart/ui';

export type NetworkBanner = { variant: BannerVariant; message: string } | null;

const changes = (n: number) => `${n} cart ${n === 1 ? 'change' : 'changes'}`;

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
          ? "You're offline. Showing saved data."
          : `You're offline. ${changes(queued)} will sync when you're back online.`,
    };
  }
  if (isSyncing && queued > 0)
    return { variant: 'syncing', message: `Syncing ${changes(queued)}…` };
  return null;
}
