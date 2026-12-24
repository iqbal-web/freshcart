/**
 * Design tokens: the single source of truth for colour, type, spacing, radius and motion.
 * Values come from docs/05-design-guidelines.md. Components and apps never use raw values;
 * they use these tokens directly or through the Tailwind preset (`@freshcart/ui/tailwind-preset`).
 */

/** Light or dark appearance. Follows the system setting; there is no in-app switch in MVP. */
export type ColorScheme = 'light' | 'dark';

/** Every semantic colour name. Tailwind classes use the same names (`bg-surface-soft`). */
export const COLOR_TOKENS = [
  'bg',
  'surface',
  'surface-soft',
  'line',
  'ink',
  'ink-muted',
  'brand',
  'brand-deep',
  'on-brand',
  'accent',
  'on-accent',
  'warning',
  'danger',
  'offline',
  'offline-ink',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

/** Hex value of every colour token in each scheme. */
export const colors = {
  light: {
    bg: '#F3F6F1',
    surface: '#FFFFFF',
    'surface-soft': '#EEF3EC',
    line: '#DFE6DC',
    ink: '#122017',
    'ink-muted': '#5B6B60',
    brand: '#0F7A3D',
    'brand-deep': '#0B5A2D',
    'on-brand': '#FFFFFF',
    accent: '#FF5A36',
    'on-accent': '#122017',
    warning: '#9B6116',
    danger: '#B42318',
    offline: '#3B2A12',
    'offline-ink': '#FFD79A',
  },
  dark: {
    bg: '#0B120D',
    surface: '#131C16',
    'surface-soft': '#1B261E',
    line: '#26332A',
    ink: '#E9F1EA',
    'ink-muted': '#9FB2A4',
    brand: '#3FC274',
    'brand-deep': '#0B5A2D',
    'on-brand': '#08140C',
    accent: '#FF5A36',
    'on-accent': '#122017',
    warning: '#D8891F',
    danger: '#FF8A73',
    offline: '#3B2A12',
    'offline-ink': '#FFD79A',
  },
} as const satisfies Record<ColorScheme, Record<ColorToken, `#${string}`>>;

export type FontWeight = '400' | '600' | '700' | '800';

export type TextStyleToken = {
  /** Font size in pt (dp on Android, px on web). */
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
  /** Android override where Material spec differs (e.g. `title` is 600 on Android). */
  fontWeightAndroid?: FontWeight;
};

/** Font family. Loaded with expo-font on mobile and next/font on admin. */
export const fontFamily = {
  sans: 'Figtree',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
} as const;

/** Type scale. All text scales with Dynamic Type / font scale up to 200%. */
export const typography = {
  display: { fontSize: 30, lineHeight: 34, fontWeight: '800' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontWeightAndroid: '600' },
  headline: { fontSize: 19, lineHeight: 24, fontWeight: '800' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const satisfies Record<string, TextStyleToken>;

export type TypographyToken = keyof typeof typography;

/**
 * Spacing scale in pt. Keys match Tailwind's numeric scale (`p-4` = 16) so classes read
 * naturally, but only these steps exist.
 */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
} as const;

/** Named sizes that are not part of the spacing rhythm. */
export const sizes = {
  /** Screen edge padding. */
  gutter: 16,
  /** Minimum touch target (WCAG 2.5.8 / platform HIG). */
  touch: 44,
  /** `Button` size md. */
  buttonMd: 44,
  /** `Button` size lg (primary sticky footers). */
  buttonLg: 54,
  /** `IconButton` small size; keeps a 44 pt target via hitSlop. */
  iconButtonSm: 36,
  /** Bottom tab bar height, above the bottom safe area. Toasts sit this far up on tab screens. */
  tabBar: 64,
  /** Initials circle at the top of Account. */
  avatar: 56,
  /** Cart count badge minimum width / height. */
  badge: 18,
  /** `Timeline` step circle. */
  timelineDot: 28,
  /** `Timeline` line between steps. */
  timelineLine: 2,
  /** ProductCard width in horizontal rails (deals, buy again). */
  railCard: 160,
  /** Admin sidebar width. */
  sidebar: 240,
  /** Admin max content width. */
  content: 1240,
} as const;

/** Corner radius in pt. `xl` sits inside the 18–22 range from the guidelines. */
export const radius = {
  none: 0,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

/** Icon sizes (Lucide) in pt. */
export const iconSize = {
  tab: 24,
  inline: 20,
  /** EmptyState illustration. */
  illustration: 40,
  strokeWidth: 2,
} as const;

/** Animation durations in ms. All non-essential motion is disabled under reduce motion. */
export const duration = {
  /** Press feedback. */
  press: 150,
  /** Toast, banner. */
  base: 250,
  /** Sheet, screen transitions. */
  screen: 350,
} as const;

/** Display time for toasts in ms. */
export const toastDuration = {
  default: 2600,
  withAction: 4000,
} as const;

/** CSS custom property name for a colour token, e.g. `--fc-surface-soft`. */
export function colorVar(token: ColorToken): `--fc-${ColorToken}` {
  return `--fc-${token}`;
}

/** Converts `#RRGGBB` to the space-separated `R G B` channel string used by Tailwind alpha values. */
export function hexToRgbChannels(hex: string): string {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Expected a #RRGGBB colour, got "${hex}"`);
  const [, r = '', g = '', b = ''] = match;
  return [r, g, b].map((part) => parseInt(part, 16)).join(' ');
}

/**
 * CSS variables for one scheme, e.g. `{ '--fc-brand': '15 122 61', ... }`.
 * Fed to `:root` on web and to NativeWind `vars()` on native.
 */
export function themeVars(scheme: ColorScheme): Record<`--fc-${ColorToken}`, string> {
  const entries = COLOR_TOKENS.map((token) => [
    colorVar(token),
    hexToRgbChannels(colors[scheme][token]),
  ]);
  return Object.fromEntries(entries) as Record<`--fc-${ColorToken}`, string>;
}
