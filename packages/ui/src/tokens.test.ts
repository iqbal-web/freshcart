import {
  COLOR_TOKENS,
  colors,
  hexToRgbChannels,
  spacing,
  sizes,
  themeVars,
  typography,
} from './tokens';

describe('tokens', () => {
  it('defines every colour token in both schemes as #RRGGBB', () => {
    for (const scheme of ['light', 'dark'] as const) {
      expect(Object.keys(colors[scheme]).sort()).toEqual([...COLOR_TOKENS].sort());
      for (const value of Object.values(colors[scheme])) {
        expect(value).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it('keeps spacing on the 4 pt grid', () => {
    for (const value of Object.values(spacing)) {
      expect(value % 4).toBe(0);
    }
  });

  it('keeps the minimum touch target at 44 pt', () => {
    expect(sizes.touch).toBeGreaterThanOrEqual(44);
    expect(sizes.buttonMd).toBeGreaterThanOrEqual(sizes.touch);
  });

  it('never sets input-sized body text below 16 pt', () => {
    expect(typography.body.fontSize).toBeGreaterThanOrEqual(16);
  });
});

describe('hexToRgbChannels', () => {
  it('converts hex to space-separated channels', () => {
    expect(hexToRgbChannels('#0F7A3D')).toBe('15 122 61');
  });

  it('rejects shorthand and malformed values', () => {
    expect(() => hexToRgbChannels('#FFF')).toThrow('#RRGGBB');
    expect(() => hexToRgbChannels('green')).toThrow('#RRGGBB');
  });
});

describe('themeVars', () => {
  it('maps every token to a CSS variable for the scheme', () => {
    const vars = themeVars('dark');
    expect(Object.keys(vars)).toHaveLength(COLOR_TOKENS.length);
    expect(vars['--fc-brand']).toBe('63 194 116');
  });
});
