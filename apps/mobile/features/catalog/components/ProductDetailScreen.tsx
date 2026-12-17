import {
  EmptyState,
  IconButton,
  iconSize,
  PriceTag,
  Skeleton,
  spacing,
  useThemeColors,
} from '@freshcart/ui';
import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { CloudOff, Heart, PackageX, ShoppingBasket } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product } from '@freshcart/types';

import { useProduct } from '../hooks/useCatalog';
import { cardLabels } from '../logic/productCard';
import { stockStatus } from '../logic/stock';

import { ProductCartControls } from './ProductCartControls';

import type { ReactNode } from 'react';

import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { useCartLine } from '@/features/cart/hooks/useSetCartQty';
import { showToast } from '@/features/feedback/toastStore';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { formatLocale } from '@/lib/money';

/**
 * Product detail (FC-17, US-03): image, name, unit, price with compare-at price, stock state,
 * description, wishlist heart and cart controls. A product from a list shows at once; the
 * description follows. The wishlist (FC-31) is wired here when it lands.
 */
export function ProductDetailScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const insets = useSafeAreaInsets();
  const requireAuth = useRequireAuth();
  const query = useProduct(id);
  const product = query.data;

  if (product === null) {
    return (
      <Centered>
        <EmptyState
          icon={PackageX}
          title={t('product.goneTitle')}
          body={t('product.goneBody')}
          action={{ label: t('product.backToShopping'), onPress: () => router.navigate('/') }}
        />
      </Centered>
    );
  }
  if (!product) {
    return query.isError ? (
      <Centered>
        <EmptyState
          icon={CloudOff}
          title={t('product.loadError')}
          body={t('common.checkConnection')}
          action={{ label: t('common.tryAgain'), onPress: () => void query.refetch() }}
        />
      </Centered>
    ) : (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('product.loading')}
        className="flex-1 gap-4 bg-surface"
      >
        <Skeleton className="aspect-square w-full rounded-none" />
        <View className="gap-3 px-gutter">
          <Skeleton shape="text" className="w-3/4" />
          <Skeleton shape="text" className="w-1/3" />
        </View>
      </View>
    );
  }

  const labels = cardLabels(product);
  const stock = stockStatus(product.available);
  const locale = formatLocale();
  const meta = [product.unit, product.categoryName].filter(Boolean).join(' · ');

  return (
    <View className="flex-1 bg-surface">
      <Stack.Screen options={{ title: product.name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerClassName="gap-4 pb-6">
        <NetworkBanner className="px-gutter" />
        <View className="aspect-square items-center justify-center bg-surface-soft">
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              accessibilityLabel={product.name}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <ShoppingBasket
              size={iconSize.illustration}
              color={palette['ink-muted']}
              strokeWidth={iconSize.strokeWidth}
              accessibilityElementsHidden
            />
          )}
          <View className="absolute right-3 top-3">
            <IconButton
              icon={Heart}
              accessibilityLabel={labels.favourite}
              variant="filled"
              color="ink-muted"
              selected={false}
              onPress={() => {
                if (requireAuth({ pathname: '/product/[id]', params: { id } })) {
                  showToast({ message: t('common.wishlistComingSoon') });
                }
              }}
            />
          </View>
        </View>

        <View className="gap-3 px-gutter">
          <View className="gap-1">
            <Text accessibilityRole="header" className="font-sans text-title text-ink">
              {product.name}
            </Text>
            {meta ? <Text className="font-sans text-caption text-ink-muted">{meta}</Text> : null}
          </View>
          {product.compareAtCents === null ? (
            <PriceTag cents={product.priceCents} locale={locale} size="lg" />
          ) : (
            <PriceTag
              cents={product.priceCents}
              compareAtCents={product.compareAtCents}
              accessibilityLabel={labels.price}
              locale={locale}
              size="lg"
            />
          )}
          <View className="flex-row items-center gap-2">
            <View
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: palette[stock.color] }}
            />
            <Text className="font-sans text-label" style={{ color: palette[stock.color] }}>
              {stock.label}
            </Text>
          </View>
          {query.isPlaceholderData ? (
            <View accessibilityLabel={t('product.loadingDescription')} className="gap-2">
              <Skeleton shape="text" className="w-full" />
              <Skeleton shape="text" className="w-2/3" />
            </View>
          ) : product.description ? (
            <Text className="font-sans text-body text-ink-muted">{product.description}</Text>
          ) : null}
        </View>
      </ScrollView>

      <View
        className="border-t border-line bg-surface px-gutter pt-3"
        style={{ paddingBottom: insets.bottom + spacing[3] }}
      >
        <CartControls product={product} onViewCart={() => router.navigate('/cart')} />
      </View>
    </View>
  );
}

/** The footer controls with the product's live cart line (a hook, so it sits in its own component). */
function CartControls({ product, onViewCart }: { product: Product; onViewCart: () => void }) {
  const line = useCartLine(product);
  return (
    <ProductCartControls
      product={product}
      quantity={line.quantity}
      onAdd={line.add}
      onChangeQuantity={line.change}
      onViewCart={onViewCart}
    />
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <View className="flex-1 justify-center bg-surface px-gutter">{children}</View>;
}
