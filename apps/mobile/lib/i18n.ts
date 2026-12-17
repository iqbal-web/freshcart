/**
 * App translations (FC-21, ADR-033): i18next with English and Bangla catalogues bundled in
 * locales/. Starts in the device language when it is one we ship, else English; a choice made
 * on the Account tab (features/settings/languageStore.ts) overrides that.
 *
 * Components call `useTranslation()` so they re-render when the language changes. Plain logic
 * that builds words (error messages, labels) calls `i18n.t` and runs inside those renders.
 */
import { getLocales, type Locale } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import bn from '@/locales/bn.json';
import en from '@/locales/en.json';

export const LANGUAGES = ['en', 'bn'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'en';

/** Each language in its own script, so a user can find theirs whatever the app shows. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', bn: 'বাংলা' };

/** The BCP 47 locale Intl formats numbers and money with in each language. */
export const FORMAT_LOCALES: Record<Language, string> = { en: 'en-US', bn: 'bn-BD' };

export const resources = { en: { translation: en }, bn: { translation: bn } } as const;

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** The first of the device's preferred languages that we ship, else English. */
export function deviceLanguage(locales: readonly Pick<Locale, 'languageCode'>[] = getLocales()) {
  const match = locales.find((l) => isLanguage(l.languageCode));
  return isLanguage(match?.languageCode) ? match.languageCode : DEFAULT_LANGUAGE;
}

/** The language the app shows now. */
export function currentLanguage(): Language {
  return isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;
}

void i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  // React escapes text itself; escaping here would show "&amp;" in names.
  interpolation: { escapeValue: false },
  // The catalogues are bundled, so init finishes before the first render.
  initAsync: false,
});

export default i18n;
