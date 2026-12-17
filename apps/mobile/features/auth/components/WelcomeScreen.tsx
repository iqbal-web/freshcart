import { Button } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '../store';

/** Welcome (US-A1): Create account (primary), Sign in, Continue as guest. No tab bar. */
export function WelcomeScreen() {
  const router = useRouter();
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 justify-end gap-8 px-gutter py-8">
        <View className="gap-3">
          <Text accessibilityRole="header" className="font-sans text-display text-brand">
            FreshCart
          </Text>
          <Text className="font-sans text-headline text-ink">
            Groceries at your door in about 45 minutes
          </Text>
          <Text className="font-sans text-body text-ink-muted">
            Fresh produce, daily staples and live tracking, on iOS and Android.
          </Text>
        </View>
        <View className="gap-3">
          <Button
            label="Create account"
            size="lg"
            fullWidth
            onPress={() => router.push('/sign-up')}
          />
          <Button
            label="Sign in"
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => router.push('/sign-in')}
          />
          <Button
            label="Continue as guest"
            variant="ghost"
            fullWidth
            onPress={() => {
              continueAsGuest();
              router.replace('/');
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
