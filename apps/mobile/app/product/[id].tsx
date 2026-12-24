import { Stack, useLocalSearchParams } from 'expo-router';

import { ProductDetailScreen } from '@/features/catalog/components/ProductDetailScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Product detail, pushed over the tabs (docs/02 route tree, docs/05 §3 pushed screens). */
export default function ProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={pushedScreenOptions} />
      <ProductDetailScreen id={id} />
    </>
  );
}
