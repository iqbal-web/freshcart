import { Button, iconSize, useThemeColors } from '@freshcart/ui';
import { type Href, useRouter } from 'expo-router';
import { UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useAuthStore } from '../store';

type Props = {
  title: string;
  body: string;
  /** Where to come back to after signing in or creating an account (US-A5). */
  returnTo: Href;
};

/**
 * Shown to guests on screens that need an account: order history, account details (US-A6).
 * Sign in and Create account both bring the user back here afterwards.
 */
export function SignInPrompt({ title, body, returnTo }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const rememberReturnTo = useAuthStore((s) => s.rememberReturnTo);

  const open = (href: '/sign-in' | '/sign-up') => {
    rememberReturnTo(returnTo);
    router.push(href);
  };

  return (
    <View className="flex-1 items-center justify-center gap-4 py-8">
      <UserRound
        size={iconSize.illustration}
        color={palette.brand}
        strokeWidth={iconSize.strokeWidth}
      />
      <View className="items-center gap-2">
        <Text accessibilityRole="header" className="text-center font-sans text-headline text-ink">
          {title}
        </Text>
        <Text className="text-center font-sans text-body text-ink-muted">{body}</Text>
      </View>
      <View className="w-full gap-3">
        <Button label={t('auth.signIn')} fullWidth onPress={() => open('/sign-in')} />
        <Button
          label={t('auth.createAccount')}
          variant="secondary"
          fullWidth
          onPress={() => open('/sign-up')}
        />
      </View>
    </View>
  );
}
