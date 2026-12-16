import { Badge, Button, Chip, PriceTag } from '@freshcart/ui';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CATEGORIES = ['All', 'Fruit', 'Dairy', 'Bakery'] as const;

/**
 * Placeholder start screen (route: app/index.tsx) showing tokens, fonts, light/dark theming and
 * the first @freshcart/ui components. Replaced by the tab layout in FC-14; strings move to i18n
 * with real screens (FC-21).
 */
export function StartPlaceholder() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [isLoading, setIsLoading] = useState(false);

  const simulateLoad = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 1500);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="gap-6 px-gutter py-8">
        <View className="gap-3">
          <Text accessibilityRole="header" className="font-sans text-display text-brand">
            FreshCart
          </Text>
          <Text className="font-sans text-body text-ink">
            Groceries at your door, fresh and fast.
          </Text>
          <View className="self-start rounded-full bg-surface-soft px-3 py-1">
            <Text className="font-sans text-caption text-ink-muted">
              Design system preview · FC-07
            </Text>
          </View>
        </View>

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
          <Text className="font-sans text-headline text-ink">Badges and prices</Text>
          <View className="flex-row flex-wrap items-center gap-3">
            <Badge variant="deal" label="20% off" />
            <Badge variant="lowStock" label="Only 3 left" />
            <Badge variant="count" count={3} accessibilityLabel="3 items in cart" />
            <Badge variant="count" count={120} accessibilityLabel="120 items in cart" />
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
      </ScrollView>
    </SafeAreaView>
  );
}
