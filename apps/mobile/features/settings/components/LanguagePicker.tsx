import { Chip } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useLanguageStore } from '../languageStore';

import { LANGUAGE_NAMES, LANGUAGES, isLanguage } from '@/lib/i18n';

/** English / বাংলা choice on the Account tab (FC-21). Works for guests too. */
export function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const setLanguage = useLanguageStore((s) => s.setLanguage);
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
            onPress={() => setLanguage(language)}
          />
        ))}
      </View>
    </View>
  );
}
