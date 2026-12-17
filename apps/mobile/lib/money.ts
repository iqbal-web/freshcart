/**
 * Money in the language the app shows (ADR-033): Bangla gets Bangla digits via `bn-BD`, the
 * currency stays USD. Like `i18n.t`, call it during a render that `useTranslation()` re-runs
 * when the language changes.
 */
import { formatMoney } from '@freshcart/ui';

import { currentLanguage, FORMAT_LOCALES } from './i18n';

/** The BCP 47 locale for `PriceTag` / `ProductCard`, which format their own prices. */
export const formatLocale = (): string => FORMAT_LOCALES[currentLanguage()];

export const money = (cents: number): string => formatMoney(cents, { locale: formatLocale() });
