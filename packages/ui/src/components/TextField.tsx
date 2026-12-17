import { type Ref, useState } from 'react';
import { Text, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

type Props = Omit<TextInputProps, 'style' | 'className' | 'editable' | 'placeholderTextColor'> & {
  /** Visible label above the field; also the field's accessible name. */
  label: string;
  /** Inline error under the field (US-A2). Turns the border `danger` and is read with the field. */
  error?: string | undefined;
  /** Helper text shown when there is no error, e.g. "Optional". */
  hint?: string | undefined;
  disabled?: boolean;
  /** For focusing the field, e.g. the first invalid one after submit. */
  ref?: Ref<TextInputInstance>;
};

/**
 * Labelled text input with inline error. Body size (16) so iOS never zooms on focus, at least
 * 44 pt tall, `surface-soft` fill (docs/05-design-guidelines.md).
 */
export function TextField({
  label,
  error,
  hint,
  disabled = false,
  ref,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const palette = useThemeColors();
  const [focused, setFocused] = useState(false);
  const message = error ?? hint;

  const border = error ? 'border-danger' : focused ? 'border-brand' : 'border-line';

  return (
    <View className="gap-2">
      <Text className="font-sans text-label text-ink">{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        // Read after the label, so a screen reader user hears what is wrong on focus.
        accessibilityHint={message}
        accessibilityState={{ disabled }}
        editable={!disabled}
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
        className={`min-h-touch rounded-md border bg-surface-soft px-3 py-2 font-sans text-body text-ink ${border} ${
          disabled ? 'opacity-50' : ''
        }`}
        {...input}
      />
      {message ? (
        <Text
          // Announced as soon as it appears (Android); iOS reads it with the field via the hint.
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          className={`font-sans text-caption ${error ? 'text-danger' : 'text-ink-muted'}`}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}
