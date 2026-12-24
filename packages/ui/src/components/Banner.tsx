import { type ComponentType } from 'react';
import { Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { type ColorToken, iconSize } from '../tokens';

import { type IconProps } from './Button';

export type BannerVariant = 'offline' | 'syncing' | 'info';

type Props = {
  variant: BannerVariant;
  message: string;
  icon?: ComponentType<IconProps> | undefined;
};

const STYLE: Record<BannerVariant, { box: string; text: string; ink: ColorToken }> = {
  offline: { box: 'bg-offline', text: 'text-offline-ink', ink: 'offline-ink' },
  syncing: { box: 'bg-surface-soft border border-line', text: 'text-ink', ink: 'brand' },
  info: { box: 'bg-surface-soft border border-line', text: 'text-ink', ink: 'ink-muted' },
};

/**
 * Status strip under the app bar that pushes content down (docs/05): offline, syncing, info.
 * Announced politely when it appears or changes, without taking focus.
 */
export function Banner({ variant, message, icon: Icon }: Props) {
  const palette = useThemeColors();
  const style = STYLE[variant];
  return (
    <View
      accessible
      accessibilityRole={variant === 'offline' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      accessibilityLabel={message}
      className={`flex-row items-center gap-3 rounded-xl px-4 py-3 ${style.box}`}
    >
      {Icon ? (
        <Icon
          size={iconSize.inline}
          color={palette[style.ink]}
          strokeWidth={iconSize.strokeWidth}
        />
      ) : null}
      <Text className={`flex-1 font-sans text-label ${style.text}`}>{message}</Text>
    </View>
  );
}
