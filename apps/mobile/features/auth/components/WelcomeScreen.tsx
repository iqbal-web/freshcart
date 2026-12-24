import { Button } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '../store';

/** Welcome (US-A1): Create account (primary), Sign in, Continue as guest. No tab bar. */
export function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 justify-end gap-8 px-gutter py-8">
        <View className="gap-3">
          <Text accessibilityRole="header" className="font-sans text-display text-brand">
            FreshCart
          </Text>
          <Text className="font-sans text-headline text-ink">{t('auth.welcome.tagline')}</Text>
          <Text className="font-sans text-body text-ink-muted">{t('auth.welcome.body')}</Text>
        </View>
        <View className="gap-3">
          <Button
            label={t('auth.createAccount')}
            size="lg"
            fullWidth
            onPress={() => router.push('/sign-up')}
          />
          <Button
            label={t('auth.signIn')}
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => router.push('/sign-in')}
          />
          <Button
            label={t('auth.welcome.guest')}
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
