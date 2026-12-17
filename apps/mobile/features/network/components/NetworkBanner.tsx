import { Banner } from '@freshcart/ui';
import { CloudOff, RefreshCw } from 'lucide-react-native';
import { View } from 'react-native';

import { useNetworkBanner } from '../useNetworkStatus';

/**
 * Offline / syncing strip at the top of a screen's content (docs/05 Banner, US-15).
 * `className` wraps it, e.g. for padding, only while it shows, so it never leaves a gap.
 */
export function NetworkBanner({ className }: { className?: string }) {
  const banner = useNetworkBanner();
  if (!banner) return null;
  const content = (
    <Banner
      variant={banner.variant}
      message={banner.message}
      icon={banner.variant === 'offline' ? CloudOff : RefreshCw}
    />
  );
  return className ? <View className={className}>{content}</View> : content;
}
