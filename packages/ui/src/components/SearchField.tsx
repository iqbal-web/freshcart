import { type ComponentType, type Ref, useState } from 'react';
import { TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize } from '../tokens';

import { IconButton } from './IconButton';

import type { IconProps } from './Button';

type Props = Omit<
  TextInputProps,
  'style' | 'className' | 'placeholderTextColor' | 'value' | 'onChangeText'
> & {
  value: string;
  onChangeText: (text: string) => void;
  /** Accessible name, e.g. "Search products". The placeholder alone is not a label. */
  label: string;
  icons: { search: ComponentType<IconProps>; clear: ComponentType<IconProps> };
  /** Accessible name of the clear button, e.g. "Clear search". */
  clearLabel: string;
  ref?: Ref<TextInputInstance>;
};

/**
 * Search box with a leading icon and a clear button once there is text (docs/05 Search).
 * Body size (16) so iOS never zooms on focus; at least 44 pt tall.
 */
export function SearchField({
  value,
  onChangeText,
  label,
  icons,
  clearLabel,
  ref,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const palette = useThemeColors();
  const [focused, setFocused] = useState(false);
  const Search = icons.search;

  return (
    <View
      className={`min-h-touch flex-row items-center gap-2 rounded-xl border bg-surface-soft pl-3 ${
        focused ? 'border-brand' : 'border-line'
      }`}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Search
          size={iconSize.inline}
          color={palette['ink-muted']}
          strokeWidth={iconSize.strokeWidth}
        />
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        accessibilityRole="search"
        accessibilityLabel={label}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="never"
        placeholderTextColor={palette['ink-muted']}
        selectionColor={palette.brand}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className="min-h-touch flex-1 py-2 font-sans text-body text-ink"
        {...input}
      />
      {value ? (
        <IconButton
          icon={icons.clear}
          accessibilityLabel={clearLabel}
          onPress={() => onChangeText('')}
          size={36}
          color="ink-muted"
        />
      ) : (
        // Keeps the right padding the clear button would otherwise provide.
        <View className="w-1" />
      )}
    </View>
  );
}
