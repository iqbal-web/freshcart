import { sizes, spacing } from '@freshcart/ui';
import { ScrollView } from 'react-native';

import type { Product } from '@freshcart/types';

import { CatalogCard } from './CatalogCard';

/** One card plus the gap after it, so each swipe stops on a card edge (docs/05 rails). */
const SNAP = sizes.railCard + spacing[3];

/**
 * Horizontal snap-scrolling rail. Bleeds to the screen edges and puts the gutter back as
 * content padding, so the first card lines up with the text above it.
 */
export function ProductRail({ products, label }: { products: Product[]; label: string }) {
  return (
    <ScrollView
      horizontal
      accessibilityLabel={label}
      showsHorizontalScrollIndicator={false}
      snapToInterval={SNAP}
      decelerationRate="fast"
      className="-mx-gutter"
      contentContainerClassName="gap-3 px-gutter"
    >
      {products.map((p) => (
        <CatalogCard key={p.id} product={p} layout="rail" />
      ))}
    </ScrollView>
  );
}
