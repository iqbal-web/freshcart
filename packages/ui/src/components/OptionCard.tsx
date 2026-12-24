import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

import { pressFeedback } from './pressFeedback';

type Props = {
  title: string;
  /** Second line, e.g. the street and city of an address. */
  description?: string | undefined;
  selected: boolean;
  onPress: () => void;
  /** `radio` (default) inside an `accessibilityRole="radiogroup"`, or `checkbox`. */
  role?: 'radio' | 'checkbox';
  disabled?: boolean;
  /** Why it cannot be chosen, e.g. "Full". Shown and announced when disabled (US-31). */
  disabledReason?: string | undefined;
};

/**
 * A choice card for addresses, delivery slots and payment (docs/05 OptionCard). The whole card
 * is one touch target, announced as a radio or checkbox with its state.
 */
export function OptionCard({
  title,
  description,
  selected,
  onPress,
  role = 'radio',
  disabled = false,
  disabledReason,
}: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);
  const reason = disabled ? disabledReason : undefined;
  const label = [title, description, reason].filter(Boolean).join(', ');

  const card = selected ? 'border-brand bg-surface-soft' : 'border-line bg-surface';
  const shape = role === 'radio' ? 'rounded-full' : 'rounded-sm';
  const ring = selected ? 'border-brand' : 'border-ink-muted';

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-touch flex-row items-start gap-3 rounded-xl border-2 p-4 ${card} ${disabled ? 'opacity-50' : ''} ${pressedClassName}`}
      {...feedback}
    >
      <View className={`mt-0.5 h-5 w-5 items-center justify-center border-2 ${shape} ${ring}`}>
        {selected ? <View className={`h-2.5 w-2.5 bg-brand ${shape}`} /> : null}
      </View>
      <View className="flex-1 gap-1">
        <Text className="font-sans text-label text-ink">{title}</Text>
        {description ? (
          <Text className="font-sans text-caption text-ink-muted">{description}</Text>
        ) : null}
        {reason ? <Text className="font-sans text-caption text-danger">{reason}</Text> : null}
      </View>
    </Pressable>
  );
}
