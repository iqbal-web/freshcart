import i18n from './i18n';
import { formatLocale, money } from './money';

afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('money', () => {
  it('formats cents in English by default', () => {
    expect(formatLocale()).toBe('en-US');
    expect(money(420)).toBe('$4.20');
  });

  it('uses Bangla digits in Bangla and keeps the currency', async () => {
    await i18n.changeLanguage('bn');
    expect(formatLocale()).toBe('bn-BD');
    expect(money(420)).toContain('৪.২০');
    expect(money(420)).toMatch(/US\$|\$/);
  });
});
