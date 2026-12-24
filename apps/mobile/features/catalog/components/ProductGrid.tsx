import { View } from 'react-native';

import type { Product } from '@freshcart/types';

import { CatalogCard } from './CatalogCard';

/**
 * Two-column grid for a short, fixed list (Home "Popular"). Long, paged lists use FlashList
 * instead (Search, FC-16). An odd last card keeps its column width.
 */
export function ProductGrid({ products }: { products: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < products.length; i += 2) rows.push(products.slice(i, i + 2));

  return (
    <View className="gap-3">
      {rows.map((row) => (
        <View key={row[0]?.id} className="flex-row gap-3">
          {row.map((p) => (
            <CatalogCard key={p.id} product={p} layout="grid" />
          ))}
          {row.length === 1 ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}
