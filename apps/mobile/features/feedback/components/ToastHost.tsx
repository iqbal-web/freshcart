import { sizes, Toast } from '@freshcart/ui';
import { useSegments } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '../toastStore';

/**
 * Renders the first queued toast above the bottom safe area, and above the tab bar on tab
 * screens (docs/05). Mounted once in the root layout.
 */
export function ToastHost() {
  const current = useToastStore((s) => s.queue[0]);
  const dismiss = useToastStore((s) => s.dismiss);
  const { bottom } = useSafeAreaInsets();
  const onTabs = useSegments()[0] === '(tabs)';

  if (!current) return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0"
      style={{ paddingBottom: bottom + (onTabs ? sizes.tabBar : 0) }}
    >
      <Toast
        // A new key restarts the timer and the fade for each toast.
        key={current.id}
        message={current.message}
        {...(current.action ? { action: current.action } : {})}
        onDismiss={() => dismiss(current.id)}
      />
    </View>
  );
}
