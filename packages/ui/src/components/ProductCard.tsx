import { Image } from 'expo-image';
import { memo, type ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { isLowStock } from '../format';
import { useThemeColors } from '../theme/useThemeColors';
import { duration } from '../tokens';

import { Badge } from './Badge';
import { type IconProps } from './Button';
import { ExpandIn, useJustAdded } from './ExpandIn';
import { IconButton } from './IconButton';
import { pressFeedback } from './pressFeedback';
import { PriceTag } from './PriceTag';
import { QuantityStepper } from './QuantityStepper';

/** What a card needs to know about a product; apps map their domain type to this. */
export type ProductCardData = {
  id: string;
  name: string;
  /** e.g. "1 kg", "6 pack". */
  unit: string;
  imageUrl: string | null;
  priceCents: number;
  compareAtCents: number | null;
  stockQty: number;
};

type Props = {
  product: ProductCardData;
  layout?: 'grid' | 'rail';
  /** Quantity already in the cart; above 0 the add button becomes a stepper. */
  quantity: number;
  isFavourite: boolean;
  onPress: () => void;
  onAdd: () => void;
  onChangeQuantity: (next: number) => void;
  onToggleFavourite: () => void;
  locale?: string;
  icons: {
    favourite: ComponentType<IconProps>;
    add: ComponentType<IconProps>;
    decrease: ComponentType<IconProps>;
    remove: ComponentType<IconProps>;
  };
  /** Translated strings; all are required so nothing is announced in the wrong language. */
  labels: {
    /** Whole-card name, e.g. "Bananas, 1 kg, $1.99". */
    card: string;
    /** Spoken price, e.g. "Now $1.99, was $2.49". */
    price: string;
    add: string;
    favourite: string;
    unfavourite: string;
    /** e.g. "20% off"; shown when there is a compare-at price. */
    deal: string;
    /** e.g. "Only 3 left"; shown when stock is low and there is no deal. */
    lowStock: string;
    outOfStock: string;
    stepper: { increase: string; decrease: string; remove: string; value: (n: number) => string };
  };
};

function ProductCardComponent({
  product,
  layout = 'grid',
  quantity,
  isFavourite,
  onPress,
  onAdd,
  onChangeQuantity,
  onToggleFavourite,
  locale,
  icons,
  labels,
}: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);
  const isSoldOut = product.stockQty <= 0;
  // The stepper grows out of the + button only on a real add, not when a cell is reused.
  const justAdded = useJustAdded(product.id, quantity);
  const { compareAtCents } = product;
  const dealCompareAt =
    compareAtCents !== null && compareAtCents > product.priceCents ? compareAtCents : null;
  const badge =
    dealCompareAt !== null
      ? ({ variant: 'deal', label: labels.deal } as const)
      : isLowStock(product.stockQty)
        ? ({ variant: 'lowStock', label: labels.lowStock } as const)
        : null;
  const priceProps =
    dealCompareAt !== null
      ? { compareAtCents: dealCompareAt, accessibilityLabel: labels.price }
      : { accessibilityLabel: labels.price };

  return (
    <View
      className={`overflow-hidden rounded-xl border border-line bg-surface ${
        layout === 'rail' ? 'w-rail-card' : 'flex-1'
      }`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={labels.card}
        onPress={onPress}
        className={pressedClassName}
        {...feedback}
      >
        <View className="aspect-square bg-surface-soft">
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              recyclingKey={product.id}
              transition={duration.base}
              accessibilityIgnoresInvertColors
            />
          ) : null}
        </View>
        <View className="gap-1 px-3 pt-2">
          <Text className="font-sans text-label text-ink" numberOfLines={2}>
            {product.name}
          </Text>
          <Text className="font-sans text-caption text-ink-muted">{product.unit}</Text>
          <PriceTag cents={product.priceCents} {...priceProps} {...(locale ? { locale } : {})} />
        </View>
      </Pressable>

      {badge ? (
        <View className="absolute left-2 top-2">
          <Badge {...badge} />
        </View>
      ) : null}
      <View className="absolute right-1 top-1">
        <IconButton
          icon={icons.favourite}
          accessibilityLabel={isFavourite ? labels.unfavourite : labels.favourite}
          selected={isFavourite}
          color={isFavourite ? 'accent' : 'ink-muted'}
          variant="filled"
          size={36}
          onPress={onToggleFavourite}
        />
      </View>

      <View className="min-h-touch flex-row items-center justify-end px-3 pb-3 pt-1">
        {isSoldOut ? (
          <Text className="flex-1 font-sans text-caption text-ink-muted">{labels.outOfStock}</Text>
        ) : quantity > 0 ? (
          <ExpandIn play={justAdded}>
            <QuantityStepper
              value={quantity}
              max={product.stockQty}
              onChange={onChangeQuantity}
              icons={{ increase: icons.add, decrease: icons.decrease, remove: icons.remove }}
              labels={labels.stepper}
              compact
            />
          </ExpandIn>
        ) : (
          <IconButton
            icon={icons.add}
            accessibilityLabel={labels.add}
            onPress={onAdd}
            color="on-brand"
            variant="brand"
          />
        )}
      </View>
    </View>
  );
}

/**
 * Product tile for grids and rails: image, name, unit, price, deal or low-stock badge,
 * wishlist heart, and add → stepper. Memoised for FlashList.
 */
export const ProductCard = memo(ProductCardComponent);
