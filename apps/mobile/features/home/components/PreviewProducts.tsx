import { formatMoney, ProductCard, type ProductCardData } from '@freshcart/ui';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

const PRODUCTS: ProductCardData[] = [
  {
    id: 'ban',
    name: 'Bananas',
    unit: '1 kg',
    imageUrl: null,
    priceCents: 199,
    compareAtCents: 249,
    stockQty: 40,
  },
  {
    id: 'mil',
    name: 'Whole milk',
    unit: '1 L',
    imageUrl: null,
    priceCents: 129,
    compareAtCents: null,
    stockQty: 3,
  },
  {
    id: 'brd',
    name: 'Sourdough loaf',
    unit: '800 g',
    imageUrl: null,
    priceCents: 449,
    compareAtCents: null,
    stockQty: 12,
  },
  {
    id: 'egg',
    name: 'Free-range eggs',
    unit: '12 pack',
    imageUrl: null,
    priceCents: 389,
    compareAtCents: null,
    stockQty: 0,
  },
];

const ICONS = { favourite: Heart, add: Plus, decrease: Minus, remove: Trash2 };

/** Design-system preview, part 3: ProductCard in a grid and a rail (FC-07 batch C). */
export function PreviewProducts() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [favourites, setFavourites] = useState<Record<string, boolean>>({ mil: true });

  const card = (product: ProductCardData, layout: 'grid' | 'rail') => {
    const price = formatMoney(product.priceCents);
    const was = product.compareAtCents === null ? null : formatMoney(product.compareAtCents);
    return (
      <ProductCard
        key={`${layout}-${product.id}`}
        product={product}
        layout={layout}
        quantity={cart[product.id] ?? 0}
        isFavourite={favourites[product.id] ?? false}
        onPress={() => undefined}
        onAdd={() => setCart((c) => ({ ...c, [product.id]: 1 }))}
        onChangeQuantity={(n) => setCart((c) => ({ ...c, [product.id]: n }))}
        onToggleFavourite={() => setFavourites((f) => ({ ...f, [product.id]: !f[product.id] }))}
        icons={ICONS}
        labels={{
          card: `${product.name}, ${product.unit}, ${price}`,
          price: was ? `Now ${price}, was ${was}` : price,
          add: `Add ${product.name} to cart`,
          favourite: `Add ${product.name} to wishlist`,
          unfavourite: `Remove ${product.name} from wishlist`,
          deal: '20% off',
          lowStock: `Only ${product.stockQty} left`,
          outOfStock: 'Out of stock',
          stepper: {
            increase: `Add one more ${product.name}`,
            decrease: `Remove one ${product.name}`,
            remove: `Remove ${product.name} from cart`,
            value: (n) => `${n} ${product.name} in cart`,
          },
        }}
      />
    );
  };

  return (
    <View className="gap-3">
      <Text className="font-sans text-headline text-ink">Product cards</Text>
      <View className="flex-row gap-3">{PRODUCTS.slice(0, 2).map((p) => card(p, 'grid'))}</View>
      <View className="flex-row gap-3">{PRODUCTS.slice(2, 4).map((p) => card(p, 'grid'))}</View>
      <Text className="font-sans text-label text-ink-muted">Rail</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3"
      >
        {PRODUCTS.map((p) => card(p, 'rail'))}
      </ScrollView>
    </View>
  );
}
