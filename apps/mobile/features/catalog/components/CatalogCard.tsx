import { ProductCard } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';

import type { Product } from '@freshcart/types';

import { cardLabels, toCardData } from '../logic/productCard';

import { showToast } from '@/features/feedback/toastStore';

const ICONS = { favourite: Heart, add: Plus, decrease: Minus, remove: Trash2 };

const comingSoon = (what: string) => () => showToast({ message: `${what} is coming soon` });

/**
 * A catalog product as a ProductCard; a tap opens its detail screen. Cart (FC-18) and wishlist
 * (FC-31) are wired here as they land, so Home rails and the Search grid pick them up together. Until then
 * each action says so instead of doing nothing.
 */
export function CatalogCard({ product, layout }: { product: Product; layout: 'grid' | 'rail' }) {
  const router = useRouter();
  return (
    <ProductCard
      product={toCardData(product)}
      layout={layout}
      quantity={0}
      isFavourite={false}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      onAdd={comingSoon('Adding to cart')}
      onChangeQuantity={comingSoon('Adding to cart')}
      onToggleFavourite={comingSoon('The wishlist')}
      icons={ICONS}
      labels={cardLabels(product)}
    />
  );
}
