import { Badge, Button, IconButton, PriceTag, QuantityStepper } from '@freshcart/ui';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { Favorite } from '@freshcart/types';

import { wasCents } from '../logic/wishlist';

import { useCartLine } from '@/features/cart/hooks/useSetCartQty';
import { cardLabels } from '@/features/catalog/logic/productCard';
import { formatLocale, money } from '@/lib/money';

const STEPPER_ICONS = { increase: Plus, decrease: Minus, remove: Trash2 };

type Props = {
  favorite: Favorite;
  onOpen: () => void;
  onRemove: () => void;
};

/**
 * One saved product: name and unit (a tap opens it), today's price with the earlier one struck
 * through and "Price dropped" when it is cheaper, a filled heart to remove it, and Add, which
 * turns into a stepper like the cards (US-21).
 */
export function WishlistRow({ favorite, onOpen, onRemove }: Props) {
  const { t } = useTranslation();
  const { product } = favorite;
  const line = useCartLine(product);
  const labels = cardLabels(product);
  const was = wasCents(favorite);
  const locale = formatLocale();

  return (
    <View className="flex-row gap-3 border-b border-line py-3">
      <View className="flex-1 gap-1">
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('wishlist.open', { name: product.name })}
          onPress={onOpen}
          className="min-h-touch justify-center"
        >
          <Text className="font-sans text-label text-ink" numberOfLines={2}>
            {product.name}
          </Text>
          <Text className="font-sans text-caption text-ink-muted">{product.unit}</Text>
        </Pressable>
        <View className="flex-row flex-wrap items-center gap-2">
          {was === null ? (
            <PriceTag cents={product.priceCents} locale={locale} />
          ) : (
            <>
              <PriceTag
                cents={product.priceCents}
                compareAtCents={was}
                accessibilityLabel={t('product.priceDeal', {
                  price: money(product.priceCents),
                  was: money(was),
                })}
                locale={locale}
              />
              <Badge variant="deal" label={t('wishlist.priceDropped')} />
            </>
          )}
        </View>
      </View>
      <View className="items-end justify-between gap-2">
        <IconButton
          icon={Heart}
          accessibilityLabel={labels.unfavourite}
          variant="filled"
          color="accent"
          selected
          onPress={onRemove}
        />
        {product.available === 0 ? (
          <Text className="font-sans text-caption text-ink-muted">{labels.outOfStock}</Text>
        ) : line.quantity === 0 ? (
          <Button
            label={t('wishlist.add')}
            accessibilityHint={labels.add}
            variant="secondary"
            icon={Plus}
            onPress={line.add}
          />
        ) : (
          <QuantityStepper
            value={line.quantity}
            onChange={line.change}
            max={product.available}
            icons={STEPPER_ICONS}
            labels={labels.stepper}
            compact
          />
        )}
      </View>
    </View>
  );
}
