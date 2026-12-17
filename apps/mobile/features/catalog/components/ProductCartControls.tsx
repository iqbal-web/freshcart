import { Button, formatMoney, QuantityStepper } from '@freshcart/ui';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';

import type { Product } from '@freshcart/types';

import { cardLabels } from '../logic/productCard';

const STEPPER_ICONS = { increase: Plus, decrease: Minus, remove: Trash2 };

type Props = {
  product: Product;
  /** Quantity already in the cart. */
  quantity: number;
  onAdd: () => void;
  onChangeQuantity: (next: number) => void;
  onViewCart: () => void;
};

/**
 * Detail screen footer (US-03, prototype): "Add to cart · $1.99"; once in the cart, a stepper
 * capped at the stock that is left, and "View cart". Out of stock, the button is disabled.
 */
export function ProductCartControls({
  product,
  quantity,
  onAdd,
  onChangeQuantity,
  onViewCart,
}: Props) {
  if (product.available <= 0) {
    return <Button label="Out of stock" onPress={onAdd} disabled size="lg" fullWidth />;
  }
  if (quantity === 0) {
    return (
      <Button
        label={`Add to cart · ${formatMoney(product.priceCents)}`}
        onPress={onAdd}
        size="lg"
        fullWidth
      />
    );
  }
  return (
    <View className="flex-row items-center gap-3">
      <QuantityStepper
        value={quantity}
        onChange={onChangeQuantity}
        max={product.available}
        icons={STEPPER_ICONS}
        labels={cardLabels(product).stepper}
      />
      <View className="flex-1">
        <Button label="View cart" variant="secondary" onPress={onViewCart} size="lg" fullWidth />
      </View>
    </View>
  );
}
