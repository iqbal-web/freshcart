import { Pressable, Switch as NativeSwitch, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

import { pressFeedback } from './pressFeedback';

type Props = {
  label: string;
  /** Second line under the label, e.g. why the setting matters or why it is off. */
  description?: string | undefined;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

/**
 * On/off setting: the platform's own switch (iOS switch, Material switch) with its label, the
 * whole row one 44 pt target. Announced once, as a switch with its label and state; the native
 * switch inside is hidden from screen readers so it is not read twice.
 */
export function Switch({ label, description, value, onChange, disabled = false }: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className={`min-h-touch flex-row items-center gap-3 ${disabled ? 'opacity-50' : ''} ${pressedClassName}`}
      {...feedback}
    >
      <View className="flex-1 gap-1 py-3">
        <Text className="font-sans text-label text-ink">{label}</Text>
        {description ? (
          <Text className="font-sans text-caption text-ink-muted">{description}</Text>
        ) : null}
      </View>
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        <NativeSwitch
          testID="switch-control"
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          trackColor={{ false: palette.line, true: palette.brand }}
          ios_backgroundColor={palette.line}
          thumbColor={palette.surface}
        />
      </View>
    </Pressable>
  );
}
