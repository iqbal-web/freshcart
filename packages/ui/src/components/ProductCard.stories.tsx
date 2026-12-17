import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { formatMoney } from '../format';

import { ProductCard, type ProductCardData } from './ProductCard';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

type CardProps = ComponentProps<typeof ProductCard>;

const ICONS = { favourite: Heart, add: Plus, decrease: Minus, remove: Trash2 };

function labelsFor(p: ProductCardData): CardProps['labels'] {
  const price = formatMoney(p.priceCents);
  const was = p.compareAtCents === null ? null : formatMoney(p.compareAtCents);
  return {
    card: `${p.name}, ${p.unit}, ${price}`,
    price: was === null ? price : `Now ${price}, was ${was}`,
    add: `Add ${p.name} to cart`,
    favourite: `Add ${p.name} to wishlist`,
    unfavourite: `Remove ${p.name} from wishlist`,
    deal: '20% off',
    lowStock: `Only ${p.stockQty} left`,
    outOfStock: 'Out of stock',
    stepper: {
      increase: `Add one more ${p.name}`,
      decrease: `Remove one ${p.name}`,
      remove: `Remove ${p.name} from cart`,
      value: (n) => `${n} ${p.name} in cart`,
    },
  };
}

const BANANAS: ProductCardData = {
  id: 'ban',
  name: 'Bananas',
  unit: '1 kg',
  imageUrl: null,
  priceCents: 199,
  compareAtCents: 249,
  stockQty: 40,
};
const MILK: ProductCardData = {
  id: 'mil',
  name: 'Whole milk',
  unit: '1 L',
  imageUrl: null,
  priceCents: 129,
  compareAtCents: null,
  stockQty: 3,
};
const BREAD: ProductCardData = {
  id: 'brd',
  name: 'Sourdough loaf',
  unit: '800 g',
  imageUrl: null,
  priceCents: 449,
  compareAtCents: null,
  stockQty: 12,
};
const EGGS: ProductCardData = {
  id: 'egg',
  name: 'Free-range eggs',
  unit: '12 pack',
  imageUrl: null,
  priceCents: 389,
  compareAtCents: null,
  stockQty: 0,
};

function argsFor(product: ProductCardData): CardProps {
  return {
    product,
    quantity: 0,
    isFavourite: false,
    onPress: fn(),
    onAdd: fn(),
    onChangeQuantity: fn(),
    onToggleFavourite: fn(),
    icons: ICONS,
    labels: labelsFor(product),
  };
}

const meta = {
  title: 'Components/ProductCard',
  component: ProductCard,
  args: argsFor(BREAD),
  decorators: [
    // Single cards get the rail width; the shelf stories lay out their own cards.
    (Story, { parameters }) =>
      parameters['shelf'] === true ? (
        <Story />
      ) : (
        <View className="w-rail-card">
          <Story />
        </View>
      ),
  ],
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OnSale: Story = { args: argsFor(BANANAS) };
export const LowStock: Story = { args: argsFor(MILK) };
export const SoldOut: Story = { args: argsFor(EGGS) };
export const InCart: Story = { args: { quantity: 2 } };
export const Favourite: Story = { args: { isFavourite: true } };

function Shelf({ layout }: { layout: 'grid' | 'rail' }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  return (
    <View className={layout === 'grid' ? 'flex-row flex-wrap gap-3' : 'flex-row gap-3'}>
      {[BANANAS, MILK, BREAD, EGGS].map((p) => (
        <View key={p.id} className={layout === 'grid' ? 'w-rail-card' : ''}>
          <ProductCard
            {...argsFor(p)}
            layout={layout}
            quantity={cart[p.id] ?? 0}
            isFavourite={favs[p.id] ?? false}
            onAdd={() => setCart((c) => ({ ...c, [p.id]: 1 }))}
            onChangeQuantity={(n) => setCart((c) => ({ ...c, [p.id]: n }))}
            onToggleFavourite={() => setFavs((f) => ({ ...f, [p.id]: !f[p.id] }))}
          />
        </View>
      ))}
    </View>
  );
}

/** Interactive: add, step and favourite. */
export const Grid: Story = {
  parameters: { shelf: true },
  render: () => <Shelf layout="grid" />,
};
export const Rail: Story = {
  parameters: { shelf: true },
  render: () => <Shelf layout="rail" />,
};
