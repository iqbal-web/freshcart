import { Button } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { Platform, Text, View } from 'react-native';

const noop = () => undefined;

/**
 * Apple (iOS only) and Google sign-in, shown as v2 placeholders (US-A7): visible so the layout
 * is final, disabled so nobody taps into a dead end.
 */
export function SocialButtons() {
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text className="font-sans text-caption text-ink-muted">{t('auth.social.or')}</Text>
        <View className="h-px flex-1 bg-line" />
      </View>
      {Platform.OS === 'ios' ? (
        <Button
          label={t('auth.social.apple')}
          variant="secondary"
          onPress={noop}
          disabled
          fullWidth
          accessibilityHint={t('auth.social.comingSoonHint')}
        />
      ) : null}
      <Button
        label={t('auth.social.google')}
        variant="secondary"
        onPress={noop}
        disabled
        fullWidth
        accessibilityHint={t('auth.social.comingSoonHint')}
      />
      <Text className="text-center font-sans text-caption text-ink-muted">
        {t('auth.social.comingSoon')}
      </Text>
    </View>
  );
}
