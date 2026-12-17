import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

import { pressFeedback } from './pressFeedback';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** Category filter chip. Selection is shown by fill and announced via `selected` state. */
export function Chip({ label, selected, onPress }: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-touch justify-center overflow-hidden rounded-full border px-4 ${
        selected ? 'border-brand bg-brand' : 'border-line bg-surface-soft'
      } ${pressedClassName}`}
      {...feedback}
    >
      <Text className={`font-sans text-label ${selected ? 'text-on-brand' : 'text-ink'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
