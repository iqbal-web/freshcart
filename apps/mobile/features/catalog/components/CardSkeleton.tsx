import { Skeleton } from '@freshcart/ui';
import { View } from 'react-native';

/** Placeholder in the shape of a ProductCard: square image, name, price. */
export function CardSkeleton({ className }: { className: string }) {
  return (
    <View className={`gap-2 ${className}`}>
      <Skeleton className="aspect-square w-full" />
      <Skeleton shape="text" className="w-3/4" />
      <Skeleton shape="text" className="w-1/3" />
    </View>
  );
}
