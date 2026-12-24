import { Chip } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useLanguageStore } from '../languageStore';

import { useUpdateProfile } from '@/features/account/hooks/useProfile';
import { useSession } from '@/features/auth/session';
import { LANGUAGE_NAMES, LANGUAGES, isLanguage } from '@/lib/i18n';

/**
 * English / বাংলা choice on the Account tab (FC-21). Works for guests too. Signed in, the choice
 * is also written to the profile, so emails and pushes can use it (FC-32, ADR-033); the app
 * follows the device copy either way, so a failed write changes nothing on screen.
 */
export function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const { status } = useSession();
  const saveLocale = useUpdateProfile();
  const active = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : null;

  return (
    <View className="gap-2">
      <Text className="font-sans text-caption text-ink-muted">{t('account.language')}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('account.language')}
        className="flex-row flex-wrap gap-2"
      >
        {LANGUAGES.map((language) => (
          <Chip
            key={language}
            label={LANGUAGE_NAMES[language]}
            selected={language === active}
            onPress={() => {
              setLanguage(language);
              if (status === 'signedIn') saveLocale.mutate({ locale: language });
            }}
          />
        ))}
      </View>
    </View>
  );
}
