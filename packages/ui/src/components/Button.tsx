import { type ComponentType } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize, type ColorToken } from '../tokens';

import { pressFeedback } from './pressFeedback';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'md' | 'lg';

export type IconProps = { size: number; color: string; strokeWidth: number };

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon component, e.g. a Lucide icon. Replaced by a spinner while loading. */
  icon?: ComponentType<IconProps>;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the container width (sticky footers). */
  fullWidth?: boolean;
  /** Extra hint for screen readers when the label alone is not enough. */
  accessibilityHint?: string;
};

const CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-brand',
  secondary: 'bg-surface-soft border border-line',
  ghost: 'bg-transparent',
  destructive: 'bg-accent',
};

const LABEL: Record<ButtonVariant, string> = {
  primary: 'text-on-brand',
  secondary: 'text-ink',
  ghost: 'text-brand',
  destructive: 'text-on-accent',
};

const FOREGROUND: Record<ButtonVariant, ColorToken> = {
  primary: 'on-brand',
  secondary: 'ink',
  ghost: 'brand',
  destructive: 'on-accent',
};

const SIZE: Record<ButtonSize, string> = {
  // Heights are minimums: a long label (Bangla, or text at 200%) wraps and the button grows
  // (docs/05 §3, FC-41).
  md: 'min-h-button-md rounded-md px-4 py-2',
  lg: 'min-h-button-lg rounded-lg px-5 py-2',
};

/**
 * The one primary action per screen, plus secondary, ghost and destructive actions.
 * While `loading`, a spinner replaces the icon, the label stays, and presses are ignored.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityHint,
}: Props) {
  const palette = useThemeColors();
  const foreground = palette[FOREGROUND[variant]];
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);
  const isInactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      className={`flex-row items-center justify-center gap-2 overflow-hidden ${SIZE[size]} ${
        CONTAINER[variant]
      } ${fullWidth ? 'self-stretch' : 'self-start'} ${disabled ? 'opacity-50' : ''} ${pressedClassName}`}
      {...feedback}
    >
      <View importantForAccessibility="no-hide-descendants">
        {loading ? (
          <ActivityIndicator size="small" color={foreground} />
        ) : Icon ? (
          <Icon size={iconSize.inline} color={foreground} strokeWidth={iconSize.strokeWidth} />
        ) : null}
      </View>
      <Text className={`shrink text-center font-sans text-label ${LABEL[variant]}`}>{label}</Text>
    </Pressable>
  );
}
