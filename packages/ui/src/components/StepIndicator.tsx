import { Text, View } from 'react-native';

type Props = {
  /** Step names in order, already translated, e.g. ["Address", "Delivery", "Payment"]. */
  steps: readonly string[];
  /** Index of the step on screen. */
  current: number;
  /** What the bar is, e.g. "Checkout progress". */
  label: string;
  /** Where the shopper is, read after the label, e.g. "Step 2 of 3, Delivery". */
  valueText: string;
};

/**
 * Checkout progress (docs/05 StepIndicator): a bar and a name per step, filled up to the step on
 * screen. One element for screen readers, announced as a progress bar with its value, so they
 * hear "Checkout progress, step 2 of 3, Delivery" once instead of three loose labels.
 */
export function StepIndicator({ steps, current, label, valueText }: Props) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      // Text only: React Native takes numbers or text, and the text already says "2 of 3".
      accessibilityValue={{ text: valueText }}
      className="flex-row gap-2"
    >
      {steps.map((name, i) => {
        const reached = i <= current;
        return (
          <View key={name} className="flex-1 gap-2">
            <View className={`h-1 rounded-full ${reached ? 'bg-brand' : 'bg-line'}`} />
            <Text
              numberOfLines={1}
              className={`font-sans text-caption ${
                i === current ? 'text-ink' : reached ? 'text-brand' : 'text-ink-muted'
              }`}
            >
              {name}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
