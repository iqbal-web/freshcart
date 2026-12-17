import { ProductCard } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';

import type { Product } from '@freshcart/types';

import { cardLabels, toCardData } from '../logic/productCard';

import { useCartLine } from '@/features/cart/hooks/useSetCartQty';
import { showToast } from '@/features/feedback/toastStore';

const ICONS = { favourite: Heart, add: Plus, decrease: Minus, remove: Trash2 };

const comingSoon = (what: string) => () => showToast({ message: `${what} is coming soon` });

/**
 * A catalog product as a ProductCard: a tap opens its detail screen, + adds it to the cart and
 * turns into a stepper (US-10). The wishlist (FC-31) is wired here when it lands.
 */
export function CatalogCard({ product, layout }: { product: Product; layout: 'grid' | 'rail' }) {
  const router = useRouter();
  const line = useCartLine(product);
  return (
    <ProductCard
      product={toCardData(product)}
      layout={layout}
      quantity={line.quantity}
      isFavourite={false}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      onAdd={line.add}
      onChangeQuantity={line.change}
      onToggleFavourite={comingSoon('The wishlist')}
      icons={ICONS}
      labels={cardLabels(product)}
    />
  );
}
