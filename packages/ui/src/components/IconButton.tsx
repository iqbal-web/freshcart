import { type ComponentType } from 'react';
import { Pressable } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize, sizes, type ColorToken } from '../tokens';

import { type IconProps } from './Button';
import { pressFeedback } from './pressFeedback';

export type IconButtonSize = 36 | 40 | 44;

type Props = {
  icon: ComponentType<IconProps>;
  /** Required: an icon alone has no accessible name (docs/06-coding-standards.md §6). */
  accessibilityLabel: string;
  onPress: () => void;
  size?: IconButtonSize;
  variant?: 'plain' | 'filled';
  /** Icon colour token. */
  color?: ColorToken;
  /** For toggles such as the wishlist heart. */
  selected?: boolean;
  disabled?: boolean;
};

const SIZE_CLASS: Record<IconButtonSize, string> = {
  36: 'h-icon-sm w-icon-sm',
  40: 'h-10 w-10',
  44: 'h-touch w-touch',
};

/**
 * Icon-only button. Smaller visual sizes keep a 44 pt touch target through `hitSlop`.
 */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  size = 44,
  variant = 'plain',
  color = 'ink',
  selected,
  disabled = false,
}: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);
  const slop = Math.max(0, (sizes.touch - size) / 2);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={slop}
      className={`items-center justify-center overflow-hidden rounded-full ${SIZE_CLASS[size]} ${
        variant === 'filled' ? 'bg-surface' : 'bg-transparent'
      } ${disabled ? 'opacity-50' : ''} ${pressedClassName}`}
      {...feedback}
    >
      <Icon size={iconSize.inline} color={palette[color]} strokeWidth={iconSize.strokeWidth} />
    </Pressable>
  );
}
