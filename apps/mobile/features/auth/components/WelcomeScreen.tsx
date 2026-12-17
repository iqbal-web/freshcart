import { Button } from '@freshcart/ui';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '../store';

/**
 * Welcome (US-A1). This first version only offers guest mode, so the auth gate has somewhere
 * to send first-time visitors; Create account and Sign in arrive with the auth screens (FC-13,
 * PR 3). Strings move to i18n in FC-21.
 */
export function WelcomeScreen() {
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 justify-end gap-8 px-gutter py-8">
        <View className="gap-3">
          <Text accessibilityRole="header" className="font-sans text-display text-brand">
            FreshCart
          </Text>
          <Text className="font-sans text-body text-ink">
            Groceries at your door, fresh and fast.
          </Text>
        </View>
        <Button label="Continue as guest" onPress={continueAsGuest} size="lg" fullWidth />
      </View>
    </SafeAreaView>
  );
}
