import { Badge, Button, Chip, IconButton, PriceTag } from '@freshcart/ui';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

const CATEGORIES = ['All', 'Fruit', 'Dairy', 'Bakery'] as const;

/** Design-system preview, part 1: chips, badges, prices, buttons (FC-07 batch A). */
export function PreviewBasics() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [isLoading, setIsLoading] = useState(false);
  const [isFavourite, setIsFavourite] = useState(false);

  const simulateLoad = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 1500);
  };

  return (
    <View className="gap-6">
      <View className="gap-3">
        <Text className="font-sans text-headline text-ink">Chips</Text>
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((name) => (
            <Chip
              key={name}
              label={name}
              selected={category === name}
              onPress={() => setCategory(name)}
            />
          ))}
        </View>
      </View>

      <View className="gap-3">
        <Text className="font-sans text-headline text-ink">Badges, prices, icon button</Text>
        <View className="flex-row flex-wrap items-center gap-3">
          <Badge variant="deal" label="20% off" />
          <Badge variant="lowStock" label="Only 3 left" />
          <Badge variant="count" count={3} accessibilityLabel="3 items in cart" />
          <Badge variant="count" count={120} accessibilityLabel="120 items in cart" />
          <IconButton
            icon={Heart}
            accessibilityLabel={isFavourite ? 'Remove from wishlist' : 'Add to wishlist'}
            selected={isFavourite}
            color={isFavourite ? 'accent' : 'ink'}
            onPress={() => setIsFavourite((value) => !value)}
          />
        </View>
        <PriceTag cents={199} compareAtCents={249} accessibilityLabel="Now $1.99, was $2.49" />
        <PriceTag cents={4250} size="lg" />
        <PriceTag cents={420} locale="bn-BD" />
      </View>

      <View className="gap-3">
        <Text className="font-sans text-headline text-ink">Buttons</Text>
        <Button
          label="Add to cart"
          onPress={simulateLoad}
          loading={isLoading}
          size="lg"
          fullWidth
        />
        <Button label="Secondary" variant="secondary" onPress={() => undefined} />
        <Button label="Ghost" variant="ghost" onPress={() => undefined} />
        <Button label="Remove" variant="destructive" onPress={() => undefined} />
        <Button label="Disabled" onPress={() => undefined} disabled />
      </View>
    </View>
  );
}
