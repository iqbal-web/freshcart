import { colors } from '@freshcart/ui/tokens';

import { navigationTheme, resolveColorScheme } from './theme';

describe('resolveColorScheme', () => {
  it('treats only "dark" as dark', () => {
    expect(resolveColorScheme('dark')).toBe('dark');
    expect(resolveColorScheme('light')).toBe('light');
    expect(resolveColorScheme('unspecified')).toBe('light');
    expect(resolveColorScheme(null)).toBe('light');
    expect(resolveColorScheme(undefined)).toBe('light');
  });
});

describe('navigationTheme', () => {
  it.each(['light', 'dark'] as const)('uses the %s token palette', (scheme) => {
    const theme = navigationTheme(scheme);
    expect(theme.dark).toBe(scheme === 'dark');
    expect(theme.colors.primary).toBe(colors[scheme].brand);
    expect(theme.colors.background).toBe(colors[scheme].surface);
    expect(theme.colors.text).toBe(colors[scheme].ink);
    expect(theme.colors.border).toBe(colors[scheme].line);
  });

  it('uses Figtree for every navigation font weight', () => {
    const { fonts } = navigationTheme('light');
    expect(Object.values(fonts).map((font) => font.fontFamily)).toEqual(Array(4).fill('Figtree'));
    expect(fonts.heavy.fontWeight).toBe('800');
  });
});
