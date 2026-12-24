import plugin from 'tailwindcss/plugin';

import {
  COLOR_TOKENS,
  colorVar,
  duration,
  fontFamily,
  radius,
  sizes,
  spacing,
  themeVars,
  typography,
  type ColorToken,
} from './tokens';

import type { Config } from 'tailwindcss';

const px = (value: number): string => `${value}px`;

const mapValues = <K extends string | number, V, R>(
  record: Record<K, V>,
  fn: (value: V) => R,
): Record<K, R> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, fn(value as V)])) as Record<
    K,
    R
  >;

/** `bg-brand/50` works because colours are channel variables with an alpha placeholder. */
const themeColors = Object.fromEntries(
  COLOR_TOKENS.map((token) => [token, `rgb(var(${colorVar(token)}) / <alpha-value>)`]),
) as Record<ColorToken, string>;

type FontSizeValue = [fontSize: string, options: { lineHeight: string; fontWeight: string }];

const fontSize = mapValues(typography, (style): FontSizeValue => [
  px(style.fontSize),
  { lineHeight: px(style.lineHeight), fontWeight: style.fontWeight },
]);

/**
 * Light values on `:root`, dark values under `prefers-color-scheme: dark`.
 * NativeWind v4 and the browser both read this, so one preset themes mobile and admin.
 */
const colorSchemeVariables = plugin(({ addBase }) => {
  addBase({
    ':root': themeVars('light'),
    '@media (prefers-color-scheme: dark)': { ':root': themeVars('dark') },
  });
});

/**
 * Shared Tailwind preset for NativeWind (mobile) and Next.js (admin).
 * Colours, type, spacing and radius are replaced, not extended, so only token values exist:
 * `p-7` or `text-red-500` fail to generate instead of sneaking in a magic value.
 */
const preset = {
  content: [],
  darkMode: 'media',
  theme: {
    colors: { transparent: 'transparent', current: 'currentColor', ...themeColors },
    fontFamily: { sans: [fontFamily.sans, ...fontFamily.fallback] },
    fontSize,
    spacing: {
      px: '1px',
      ...mapValues(spacing, px),
      gutter: px(sizes.gutter),
      touch: px(sizes.touch),
      'button-md': px(sizes.buttonMd),
      'button-lg': px(sizes.buttonLg),
      'icon-sm': px(sizes.iconButtonSm),
      avatar: px(sizes.avatar),
      badge: px(sizes.badge),
      'tab-bar': px(sizes.tabBar),
      'timeline-dot': px(sizes.timelineDot),
      'timeline-line': px(sizes.timelineLine),
    },
    borderRadius: mapValues(radius, px),
    extend: {
      width: { sidebar: px(sizes.sidebar), 'rail-card': px(sizes.railCard) },
      maxWidth: { content: px(sizes.content) },
      minWidth: { touch: px(sizes.touch) },
      minHeight: { touch: px(sizes.touch) },
      transitionDuration: mapValues(duration, (ms) => `${ms}ms`),
    },
  },
  plugins: [colorSchemeVariables],
} satisfies Config;

export default preset;
