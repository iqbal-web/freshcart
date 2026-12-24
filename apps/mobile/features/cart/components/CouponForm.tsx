import { Button, TextField } from '@freshcart/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useCouponStore } from '../couponStore';
import { useApplyCoupon } from '../hooks/useCartTotals';

import type { CartTotals } from '../logic/totals';

import { money } from '@/lib/money';

type Props = { status: CartTotals['coupon']; isGone: boolean };

/** US-14: apply a code; invalid codes get an inline message, not a toast. */
export function CouponForm({ status, isGone }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const apply = useApplyCoupon();
  const appliedCode = useCouponStore((s) => s.code);
  const clear = useCouponStore((s) => s.clear);

  if (appliedCode) {
    const code = appliedCode;
    const note = isGone
      ? t('cart.coupon.gone', { code })
      : status.kind === 'belowMinimum'
        ? t('cart.coupon.belowMinimum', { code, amount: money(status.shortCents) })
        : status.kind === 'applied'
          ? t('cart.coupon.appliedWithDiscount', { code, amount: money(status.discountCents) })
          : t('cart.coupon.applied', { code });
    return (
      <View className="flex-row items-center gap-3 rounded-xl border border-line px-4 py-2">
        <Text
          accessibilityLiveRegion="polite"
          className={`flex-1 font-sans text-label ${isGone ? 'text-danger' : 'text-ink'}`}
        >
          {note}
        </Text>
        <Button
          label={t('cart.coupon.remove')}
          variant="ghost"
          accessibilityHint={t('cart.coupon.removeHint', { code })}
          onPress={() => {
            clear();
            setText('');
          }}
        />
      </View>
    );
  }

  // The apply hook throws 'invalid' for a code the server rejects; anything else is the network.
  const error = apply.error
    ? apply.error.message === 'invalid'
      ? t('cart.coupon.invalid')
      : t('cart.coupon.network')
    : undefined;
  return (
    <View className="flex-row items-start gap-3">
      <View className="flex-1">
        <TextField
          label={t('cart.coupon.label')}
          placeholder={t('cart.coupon.placeholder')}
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
          label={t('cart.coupon.apply')}
          variant="secondary"
          loading={apply.isPending}
          disabled={text.trim() === ''}
          onPress={() => apply.mutate(text)}
        />
      </View>
    </View>
  );
}
