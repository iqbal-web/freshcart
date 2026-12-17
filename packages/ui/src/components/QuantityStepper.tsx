import { type ComponentType } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';

import { type IconProps } from './Button';
import { IconButton } from './IconButton';

/** Largest quantity a single cart line can hold (docs/07-testing-strategy.md, cart). */
export const MAX_LINE_QTY = 99;

type Props = {
  value: number;
  onChange: (next: number) => void;
  /** Stock or line limit; capped at MAX_LINE_QTY. */
  max?: number;
  icons: {
    increase: ComponentType<IconProps>;
    decrease: ComponentType<IconProps>;
    /** Shown instead of `decrease` at 1, where minus removes the item. */
    remove: ComponentType<IconProps>;
  };
  /** Translated labels, e.g. { increase: 'Add one more Bananas', ... }. */
  labels: {
    increase: string;
    decrease: string;
    remove: string;
    /** Spoken after every change, e.g. (n) => `${n} in cart`. */
    value: (value: number) => string;
  };
  compact?: boolean;
};

/**
 * Quantity control for a cart line. Minus at 1 calls `onChange(0)` (remove); the caller shows
 * Undo. Plus is disabled at `max`. Each change is announced to screen readers.
 */
export function QuantityStepper({
  value,
  onChange,
  max = MAX_LINE_QTY,
  icons,
  labels,
  compact = false,
}: Props) {
  const limit = Math.min(max, MAX_LINE_QTY);
  const isAtMax = value >= limit;
  const isRemoving = value <= 1;

  const change = (next: number) => {
    onChange(next);
    AccessibilityInfo.announceForAccessibility(labels.value(next));
  };

  return (
    <View
      className={`flex-row items-center self-start rounded-full bg-surface-soft ${compact ? 'gap-1' : 'gap-2'}`}
    >
      <IconButton
        icon={isRemoving ? icons.remove : icons.decrease}
        accessibilityLabel={isRemoving ? labels.remove : labels.decrease}
        onPress={() => change(value - 1)}
        size={compact ? 36 : 44}
        color={isRemoving ? 'accent' : 'ink'}
      />
      <Text
        accessibilityLabel={labels.value(value)}
        className="min-w-6 text-center font-sans text-label text-ink"
      >
        {value}
      </Text>
      <IconButton
        icon={icons.increase}
        accessibilityLabel={labels.increase}
        onPress={() => change(value + 1)}
        size={compact ? 36 : 44}
        color="brand"
        disabled={isAtMax}
      />
    </View>
  );
}
