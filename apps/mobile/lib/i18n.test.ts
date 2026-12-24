import i18n, {
  currentLanguage,
  deviceLanguage,
  FORMAT_LOCALES,
  isLanguage,
  LANGUAGES,
} from './i18n';

import bn from '@/locales/bn.json';
import en from '@/locales/en.json';

type Catalogue = { [key: string]: string | Catalogue };

function flatten(catalogue: Catalogue, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(catalogue)) {
    if (typeof value === 'string') out.set(prefix + key, value);
    else for (const entry of flatten(value, `${prefix}${key}.`)) out.set(...entry);
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/{{\s*(\w+)/g)].map((m) => m[1]).sort();

afterEach(() => i18n.changeLanguage('en'));

describe('deviceLanguage', () => {
  it('picks the first preferred language we ship', () => {
    expect(deviceLanguage([{ languageCode: 'fr' }, { languageCode: 'bn' }])).toBe('bn');
    expect(deviceLanguage([{ languageCode: 'en' }, { languageCode: 'bn' }])).toBe('en');
  });

  it('falls back to English', () => {
    expect(deviceLanguage([{ languageCode: 'hi' }])).toBe('en');
    expect(deviceLanguage([{ languageCode: null }])).toBe('en');
    expect(deviceLanguage([])).toBe('en');
  });

  it('recognises only shipped languages', () => {
    expect(LANGUAGES.every(isLanguage)).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
    expect(Object.keys(FORMAT_LOCALES).sort()).toEqual([...LANGUAGES].sort());
  });
});

describe('catalogues', () => {
  const english = flatten(en);
  const bangla = flatten(bn);

  it('has every English key in Bangla, and no others', () => {
    expect([...bangla.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('keeps the same placeholders in both languages', () => {
    for (const [key, text] of english) {
      expect({ key, names: placeholders(bangla.get(key) ?? '') }).toEqual({
        key,
        names: placeholders(text),
      });
    }
  });

  it('has no empty strings', () => {
    for (const [key, text] of [...english, ...bangla])
      expect({ key, text }).not.toEqual({ key, text: '' });
  });
});

describe('translation', () => {
  it('reads English by default in tests', () => {
    expect(currentLanguage()).toBe('en');
    expect(i18n.t('tabs.cart')).toBe('Cart');
    expect(i18n.t('common.itemCount', { count: 1 })).toBe('1 item');
    expect(i18n.t('common.itemCount', { count: 3 })).toBe('3 items');
  });

  it('switches to Bangla with Bangla digits', async () => {
    await i18n.changeLanguage('bn');
    expect(currentLanguage()).toBe('bn');
    expect(i18n.t('tabs.cart')).toBe('কার্ট');
    expect(i18n.t('common.itemCount', { count: 3 })).toBe('৩টি পণ্য');
    expect(i18n.t('auth.verify.subtitle', { email: 'a@b.co' })).toContain('a@b.co');
  });

  it('shows English for a language we do not ship', async () => {
    await i18n.changeLanguage('fr');
    expect(i18n.t('tabs.cart')).toBe('Cart');
  });
});
