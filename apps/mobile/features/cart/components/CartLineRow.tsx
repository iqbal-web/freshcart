import { formatMoney, QuantityStepper } from '@freshcart/ui';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import type { CartItem } from '@freshcart/types';

import { cardLabels } from '@/features/catalog/logic/productCard';

const STEPPER_ICONS = { increase: Plus, decrease: Minus, remove: Trash2 };

type Props = {
  item: CartItem;
  onChangeQuantity: (qty: number) => void;
  /** Removes the line; the screen offers Undo (US-12). */
  onRemove: () => void;
};

/** One cart line: name, unit price, Remove, line total and a stepper capped at the stock left. */
export function CartLineRow({ item: { product, qty }, onChangeQuantity, onRemove }: Props) {
  return (
    <View className="flex-row gap-3 border-b border-line py-3">
      <View className="flex-1 gap-1">
        <Text className="font-sans text-label text-ink" numberOfLines={2}>
          {product.name}
        </Text>
        <Text className="font-sans text-caption text-ink-muted">
          {product.unit} · {formatMoney(product.priceCents)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${product.name} from cart`}
          onPress={onRemove}
          className="min-h-touch justify-center self-start"
        >
          <Text className="font-sans text-label text-danger">Remove</Text>
        </Pressable>
      </View>
      <View className="items-end justify-between gap-2">
        <Text className="font-sans text-label text-ink">
          {formatMoney(product.priceCents * qty)}
        </Text>
        <QuantityStepper
          value={qty}
          onChange={(next) => (next === 0 ? onRemove() : onChangeQuantity(next))}
          max={product.available}
          icons={STEPPER_ICONS}
          labels={cardLabels(product).stepper}
          compact
        />
      </View>
    </View>
  );
}
