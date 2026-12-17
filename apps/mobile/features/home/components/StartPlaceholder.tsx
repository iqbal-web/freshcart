import { ScrollView, Text, View } from 'react-native';

import { PreviewBasics } from './PreviewBasics';
import { PreviewFeedback } from './PreviewFeedback';
import { PreviewProducts } from './PreviewProducts';

/**
 * Placeholder Home tab (route: app/(tabs)/(home)/index.tsx): a preview of tokens, fonts,
 * light/dark theming and the @freshcart/ui components. Replaced by the real Home in FC-15.
 */
export function StartPlaceholder() {
  return (
    // The tab stack header sits above; automatic insets let the iOS large title collapse.
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-surface"
      contentContainerClassName="gap-8 px-gutter py-8"
    >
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
      <PreviewProducts />
      <PreviewBasics />
      <PreviewFeedback />
    </ScrollView>
  );
}
