import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, Text, TextInput, type TextInputInstance, View } from 'react-native';

export const OTP_LENGTH = 6;

export type OtpInputHandle = { focus(): void };

type Props = {
  value: string;
  /** Called with digits only, at most `length` of them. */
  onChange: (value: string) => void;
  /** Called once when the last digit is entered or pasted (US-A4 auto-submit). */
  onComplete?: ((code: string) => void) | undefined;
  /** Accessible name, e.g. "6-digit code". */
  label: string;
  /** Wrong code (US-A4). Borders turn `danger`; the message is read with the field. */
  error?: string | undefined;
  disabled?: boolean;
  autoFocus?: boolean;
  length?: number;
  ref?: Ref<OtpInputHandle>;
};

/** Keeps digits only, so a pasted "Your code: 123 456" fills all six boxes. */
export function sanitizeOtp(text: string, length = OTP_LENGTH): string {
  return text.replace(/\D/g, '').slice(0, length);
}

/**
 * Six-box code input (US-A4). One real, invisible text field sits over the boxes, so typing
 * moves to the next box, backspace returns to the previous one, and paste or the keyboard's
 * one-time-code suggestion fills them all. Screen readers see a single field with its label.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  label,
  error,
  disabled = false,
  autoFocus = false,
  length = OTP_LENGTH,
  ref,
}: Props) {
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(autoFocus);

  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);

  const handleChange = (text: string) => {
    const next = sanitizeOtp(text, length);
    onChange(next);
    if (next.length === length && value.length < length) onComplete?.(next);
  };

  // The box the next digit goes into; the last box when full.
  const active = Math.min(value.length, length - 1);

  return (
    <View className="gap-2">
      <Pressable
        // Tapping any box focuses the hidden field. Hidden from screen readers: the field
        // itself is the accessible element.
        accessible={false}
        importantForAccessibility="no"
        onPress={() => input.current?.focus()}
        className="flex-row gap-2"
      >
        {Array.from({ length }, (_, i) => {
          const digit = value[i] ?? '';
          const border = error
            ? 'border-danger'
            : focused && i === active
              ? 'border-brand'
              : 'border-line';
          return (
            <View
              key={i}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              className={`h-button-lg flex-1 items-center justify-center rounded-md border-2 bg-surface-soft ${border}`}
            >
              <Text className="font-sans text-title text-ink">{digit}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={value}
          onChangeText={handleChange}
          accessibilityLabel={label}
          accessibilityHint={error}
          accessibilityState={{ disabled }}
          editable={!disabled}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          inputMode="numeric"
          // iOS and Android offer the code from the email or SMS above the keyboard.
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={length}
          caretHidden
          selectionColor="transparent"
          // Covers the boxes so taps and long-press paste land on it. Nearly, not fully,
          // transparent: some iOS versions skip code autofill for a fully invisible field.
          className="absolute inset-0 text-transparent opacity-5"
        />
      </Pressable>
      {error ? (
        <Text accessibilityLiveRegion="polite" className="font-sans text-caption text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
