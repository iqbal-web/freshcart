import { type ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize } from '../tokens';

import { type IconProps } from './Button';
import { pressFeedback } from './pressFeedback';

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Check mark, e.g. Lucide `Check`. */
  icon: ComponentType<IconProps>;
  /** Inline error under the row, e.g. terms not accepted (US-A2). */
  error?: string | undefined;
  disabled?: boolean;
};

/**
 * Checkbox with its label as one 44 pt touch target. Announced as a checkbox with its state.
 */
export function Checkbox({ label, checked, onChange, icon: Icon, error, disabled = false }: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);

  const box = checked
    ? 'border-brand bg-brand'
    : error
      ? 'border-danger bg-surface-soft'
      : 'border-line bg-surface-soft';

  return (
    <View className="gap-1">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked, disabled }}
        accessibilityHint={error}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        className={`min-h-touch flex-row items-center gap-3 ${disabled ? 'opacity-50' : ''} ${pressedClassName}`}
        {...feedback}
      >
        <View className={`h-6 w-6 items-center justify-center rounded-sm border-2 ${box}`}>
          {checked ? (
            <Icon
              size={iconSize.inline}
              color={palette['on-brand']}
              strokeWidth={iconSize.strokeWidth}
            />
          ) : null}
        </View>
        <Text className="flex-1 font-sans text-body text-ink">{label}</Text>
      </Pressable>
      {error ? (
        <Text accessibilityLiveRegion="polite" className="font-sans text-caption text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
