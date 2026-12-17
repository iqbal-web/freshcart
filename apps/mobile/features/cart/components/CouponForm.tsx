import { Button, formatMoney, TextField } from '@freshcart/ui';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useCouponStore } from '../couponStore';
import { useApplyCoupon } from '../hooks/useCartTotals';

import type { CartTotals } from '../logic/totals';

const ERRORS: Record<string, string> = {
  invalid: "This code isn't valid or has expired",
  network: "Couldn't check the code. Check your connection and try again.",
};

type Props = { status: CartTotals['coupon']; isGone: boolean };

/** US-14: apply a code; invalid codes get an inline message, not a toast. */
export function CouponForm({ status, isGone }: Props) {
  const [text, setText] = useState('');
  const apply = useApplyCoupon();
  const appliedCode = useCouponStore((s) => s.code);
  const clear = useCouponStore((s) => s.clear);

  if (appliedCode) {
    const note = isGone
      ? `${appliedCode} is no longer valid`
      : status.kind === 'belowMinimum'
        ? `Spend ${formatMoney(status.shortCents)} more to use ${appliedCode}`
        : status.kind === 'applied'
          ? `${appliedCode} applied · −${formatMoney(status.discountCents)}`
          : `${appliedCode} applied`;
    return (
      <View className="flex-row items-center gap-3 rounded-xl border border-line px-4 py-2">
        <Text
          accessibilityLiveRegion="polite"
          className={`flex-1 font-sans text-label ${isGone ? 'text-danger' : 'text-ink'}`}
        >
          {note}
        </Text>
        <Button
          label="Remove"
          variant="ghost"
          accessibilityHint={`Removes the coupon ${appliedCode}`}
          onPress={() => {
            clear();
            setText('');
          }}
        />
      </View>
    );
  }

  const error = apply.error ? (ERRORS[apply.error.message] ?? ERRORS.network) : undefined;
  return (
    <View className="flex-row items-start gap-3">
      <View className="flex-1">
        <TextField
          label="Coupon code"
          placeholder="e.g. FRESH10"
          value={text}
          onChangeText={(next) => {
            setText(next);
            if (apply.isError) apply.reset();
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={20}
          returnKeyType="done"
          onSubmitEditing={() => apply.mutate(text)}
          error={error}
        />
      </View>
      {/* Lines the button up with the field under the label. */}
      <View className="pt-7">
        <Button
          label="Apply"
          variant="secondary"
          loading={apply.isPending}
          disabled={text.trim() === ''}
          onPress={() => apply.mutate(text)}
        />
      </View>
    </View>
  );
}
