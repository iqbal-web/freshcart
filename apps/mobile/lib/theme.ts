import { colors, fontFamily, themeVars, type ColorScheme } from '@freshcart/ui/tokens';
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { vars } from 'nativewind';

/** Resolves React Native's colour scheme (which can be null or 'unspecified') to light or dark. */
export function resolveColorScheme(scheme: string | null | undefined): ColorScheme {
  return scheme === 'dark' ? 'dark' : 'light';
}

/** Navigation theme (headers, tab bar, screen background) built from the design tokens. */
export function navigationTheme(scheme: ColorScheme): Theme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = colors[scheme];
  return {
    ...base,
    dark: scheme === 'dark',
    colors: {
      ...base.colors,
      primary: palette.brand,
      background: palette.surface,
      card: palette.surface,
      text: palette.ink,
      border: palette.line,
      notification: palette.accent,
    },
    fonts: {
      regular: { fontFamily: fontFamily.sans, fontWeight: '400' },
      medium: { fontFamily: fontFamily.sans, fontWeight: '600' },
      bold: { fontFamily: fontFamily.sans, fontWeight: '700' },
      heavy: { fontFamily: fontFamily.sans, fontWeight: '800' },
    },
  };
}

/**
 * NativeWind style that sets the `--fc-*` colour variables for a scheme. Applied on the root
 * view so every `bg-surface` / `text-ink` class resolves to the right value.
 */
export function themeStyle(scheme: ColorScheme): ReturnType<typeof vars> {
  return vars(themeVars(scheme));
}
