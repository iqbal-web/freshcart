import { ProductCard } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { Product } from '@freshcart/types';

import { cardLabels, toCardData } from '../logic/productCard';

import { useCartLine } from '@/features/cart/hooks/useSetCartQty';
import { showToast } from '@/features/feedback/toastStore';
import { formatLocale } from '@/lib/money';

const ICONS = { favourite: Heart, add: Plus, decrease: Minus, remove: Trash2 };

/**
 * A catalog product as a ProductCard: a tap opens its detail screen, + adds it to the cart and
 * turns into a stepper (US-10). The wishlist (FC-31) is wired here when it lands.
 */
export function CatalogCard({ product, layout }: { product: Product; layout: 'grid' | 'rail' }) {
  // Subscribes the card to language changes, so its labels and price follow at once.
  const { t } = useTranslation();
  const router = useRouter();
  const line = useCartLine(product);
  return (
    <ProductCard
      product={toCardData(product)}
      layout={layout}
      locale={formatLocale()}
      quantity={line.quantity}
      isFavourite={false}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      onAdd={line.add}
      onChangeQuantity={line.change}
      onToggleFavourite={() => showToast({ message: t('common.wishlistComingSoon') })}
      icons={ICONS}
      labels={cardLabels(product)}
    />
  );
}
