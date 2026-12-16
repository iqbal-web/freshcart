import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PreviewBasics } from './PreviewBasics';
import { PreviewFeedback } from './PreviewFeedback';
import { PreviewProducts } from './PreviewProducts';

/**
 * Placeholder start screen (route: app/index.tsx): a preview of tokens, fonts, light/dark
 * theming and the @freshcart/ui components. Replaced by the tab layout in FC-14; strings move
 * to i18n with real screens (FC-21).
 */
export function StartPlaceholder() {
  return (
    <SafeAreaView className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="gap-8 px-gutter py-8">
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
    </SafeAreaView>
  );
}
