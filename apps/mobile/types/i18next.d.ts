/** Typed keys: `t('cart.total')` is checked against the English catalogue (ADR-033). */
import 'i18next';

import type en from '../locales/en.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
